import { useEffect, useState } from "react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { apiRequest } from "@/lib/queryClient"
import { isIosBrowser } from "@/lib/pwa"
import { locationJurisdiction } from "@shared/legislation"
import { PUBLIC_PLACES, type PushTopic } from "@shared/places"

// Alerts on this device, by browser push (the open Web Push standard). Readers choose topics and
// places; nothing is sent for anything they didn't choose. Shows "Coming soon" until the server has
// push keys, or where the browser can't do push.

const TOPICS: Array<{ id: PushTopic; en: string; es: string; helpEn: string; helpEs: string }> = [
  { id: "weather", en: "Weather warnings", es: "Avisos del tiempo", helpEn: "Severe and extreme warnings for your town, from the National Weather Service.", helpEs: "Avisos graves y extremos para tu pueblo o ciudad, del Servicio Nacional de Meteorología." },
  { id: "meetings", en: "Public meetings", es: "Reuniones públicas", helpEn: "The day before, from official calendars.", helpEs: "El día antes, de calendarios oficiales." },
  { id: "comment-periods", en: "Public comment periods", es: "Periodos de comentarios públicos", helpEn: "In the three days before they close.", helpEs: "En los tres días antes de que cierren." },
  { id: "deadlines", en: "Deadlines", es: "Fechas límite", helpEn: "In the three days before, such as tax and filing dates.", helpEs: "En los tres días antes, como fechas de contribuciones y de solicitudes." },
  { id: "road-closures", en: "Road closures", es: "Cierres de vías", helpEn: "Headlines that mention a closure or detour, from the newsrooms and agencies Citizai follows.", helpEs: "Titulares que mencionan un cierre o desvío, de los medios y agencias que Citizai sigue." },
]

type State = "loading" | "unavailable" | "ios-install" | "blocked" | "off" | "on"

const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + "=".repeat((4 - base64.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  const raw = atob(padded)
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)))
}

export function PushAlertsControl({ spanish = false, location = null }: { spanish?: boolean; location?: string | null }) {
  const t = (en: string, es: string) => spanish ? es : en
  const [state, setState] = useState<State>("loading")
  const [key, setKey] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const ownPlace = locationJurisdiction(location)
  const [topics, setTopics] = useState<PushTopic[]>([])
  const [places, setPlaces] = useState<string[]>(ownPlace ? [ownPlace] : [])
  const [endpoint, setEndpoint] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!supported()) return setState(isIosBrowser() ? "ios-install" : "unavailable")
      const res = await fetch("/api/push/key").catch(() => null)
      if (!res?.ok) return !cancelled && setState("unavailable")
      const { publicKey } = await res.json()
      if (cancelled) return
      setKey(publicKey)
      if (Notification.permission === "denied") return setState("blocked")
      const registration = await navigator.serviceWorker.getRegistration()
      const subscription = await registration?.pushManager.getSubscription()
      if (subscription) {
        setEndpoint(subscription.endpoint)
        const saved = await fetch(`/api/push/preferences?endpoint=${encodeURIComponent(subscription.endpoint)}`, { credentials: "include" }).catch(() => null)
        if (saved?.ok && !cancelled) {
          const body = await saved.json()
          setTopics(body.topics ?? [])
          if (Array.isArray(body.places) && body.places.length) setPlaces(body.places)
        }
      }
      if (!cancelled) setState(subscription ? "on" : "off")
    })()
    return () => { cancelled = true }
  }, [])

  const turnOn = async () => {
    if (!key) return
    setBusy(true); setMessage(null)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== "granted") { setState(permission === "denied" ? "blocked" : "off"); return }
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) })
      const res = await apiRequest("POST", "/api/push/subscribe", { ...subscription.toJSON(), topics, places })
      if (!res.ok) throw new Error(`subscribe ${res.status}`)
      setEndpoint(subscription.endpoint)
      setState("on")
    } catch {
      setMessage(t("Couldn't turn on alerts. Please try again.", "No se pudieron activar las alertas. Inténtalo de nuevo."))
    } finally {
      setBusy(false)
    }
  }

  const turnOff = async () => {
    setBusy(true); setMessage(null)
    try {
      const registration = await navigator.serviceWorker.getRegistration()
      const subscription = await registration?.pushManager.getSubscription()
      if (subscription) {
        await apiRequest("POST", "/api/push/unsubscribe", { endpoint: subscription.endpoint }).catch(() => null)
        await subscription.unsubscribe()
      }
      setState("off")
      setEndpoint(null)
    } finally {
      setBusy(false)
    }
  }

  // Changes while alerts are on are saved for this device right away.
  const save = async (nextTopics: PushTopic[], nextPlaces: string[]) => {
    setTopics(nextTopics); setPlaces(nextPlaces)
    if (state !== "on" || !endpoint) return
    setMessage(null)
    const res = await apiRequest("PUT", "/api/push/preferences", { endpoint, topics: nextTopics, places: nextPlaces }).catch(() => null)
    if (!res?.ok) setMessage(t("Couldn't save your alert choices. Please try again.", "No se pudieron guardar tus alertas. Inténtalo de nuevo."))
  }
  const toggle = <T extends string>(list: T[], item: T, on: boolean) => on ? [...new Set([...list, item])] : list.filter(x => x !== item)

  const test = async () => {
    setMessage(null)
    const res = await apiRequest("POST", "/api/push/test").catch(() => null)
    setMessage(res?.ok ? t("Test sent. It should appear in a moment.", "Prueba enviada. Debería aparecer en un momento.")
      : t("Couldn't send a test right now.", "No se pudo enviar una prueba ahora."))
  }

  const comingSoon = state === "loading" || state === "unavailable"
  const canChoose = state === "on" || state === "off"
  const placeTopics = topics.some(topic => topic !== "weather")
  return (
    <div className="space-y-3" data-testid="push-alerts-control">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <Label htmlFor="push-notif" className="flex items-center gap-2 text-sm font-medium">
            {t("Alerts on this device", "Alertas en este dispositivo")}
            {comingSoon && <Badge variant="secondary" className="text-[10px] font-medium">{t("Coming soon", "Próximamente")}</Badge>}
          </Label>
          <p id="push-notif-help" className="text-xs text-muted-foreground">
            {t("Choose what you want below. Citizai sends nothing you didn't choose.",
               "Elige abajo lo que quieres. Citizai no envía nada que no hayas elegido.")}
          </p>
        </div>
        <Switch
          id="push-notif"
          checked={state === "on"}
          disabled={busy || !canChoose || (state === "off" && topics.length === 0)}
          onCheckedChange={on => void (on ? turnOn() : turnOff())}
          aria-describedby="push-notif-help"
          data-testid="switch-push-notifications"
        />
      </div>
      {canChoose && (
        <fieldset className="space-y-2" data-testid="push-topics">
          <legend className="text-xs font-medium text-muted-foreground">{t("Alert me about", "Avísame de")}</legend>
          {TOPICS.map(topic => (
            <div key={topic.id} className="flex items-start gap-2">
              <Checkbox id={`push-topic-${topic.id}`} checked={topics.includes(topic.id)} disabled={busy}
                onCheckedChange={on => void save(toggle(topics, topic.id, on === true), places)} aria-describedby={`push-topic-${topic.id}-help`}
                data-testid={`checkbox-push-topic-${topic.id}`} className="mt-0.5" />
              <div className="space-y-0.5">
                <Label htmlFor={`push-topic-${topic.id}`} className="text-sm font-normal">{t(topic.en, topic.es)}</Label>
                <p id={`push-topic-${topic.id}-help`} className="text-xs text-muted-foreground">{t(topic.helpEn, topic.helpEs)}</p>
              </div>
            </div>
          ))}
          {state === "off" && topics.length === 0 && (
            <p className="text-xs text-muted-foreground">{t("Pick at least one, then turn alerts on.", "Elige al menos una y luego activa las alertas.")}</p>
          )}
        </fieldset>
      )}
      {canChoose && placeTopics && (
        <fieldset className="space-y-2" data-testid="push-places">
          <legend className="text-xs font-medium text-muted-foreground">{t("For these places", "Para estos lugares")}</legend>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {PUBLIC_PLACES.map(place => (
              <div key={place.code} className="flex items-center gap-2">
                <Checkbox id={`push-place-${place.code}`} checked={places.includes(place.code)} disabled={busy}
                  onCheckedChange={on => void save(topics, toggle(places, place.code, on === true))} data-testid={`checkbox-push-place-${place.code}`} />
                <Label htmlFor={`push-place-${place.code}`} className="text-sm font-normal">{place.name[spanish ? "es" : "en"]}</Label>
              </div>
            ))}
          </div>
          {places.length === 0 && (
            <p className="text-xs text-muted-foreground">{t("No place chosen: meetings, deadlines and closures follow the place in your profile.",
              "Sin lugar elegido: las reuniones, fechas límite y cierres siguen el lugar de tu perfil.")}</p>
          )}
        </fieldset>
      )}
      {state === "on" && topics.length === 0 && (
        <p className="text-xs text-muted-foreground">{t("Nothing is chosen, so nothing will be sent.", "No hay nada elegido, así que no se enviará nada.")}</p>
      )}
      {state === "blocked" && (
        <p className="text-xs text-muted-foreground" data-testid="text-push-blocked">
          {t("Notifications are blocked for Citizai in this browser. Allow them in your browser's site settings, then come back.",
             "Las notificaciones de Citizai están bloqueadas en este navegador. Permítelas en los ajustes del sitio y vuelve.")}
        </p>
      )}
      {state === "ios-install" && (
        <p className="text-xs text-muted-foreground" data-testid="text-push-ios">
          {t("On iPhone and iPad, add Citizai to your home screen first (Share, then Add to Home Screen), then turn this on from there.",
             "En iPhone y iPad, primero añade Citizai a tu pantalla de inicio (Compartir y luego Añadir a pantalla de inicio) y actívalo desde allí.")}
        </p>
      )}
      {state === "on" && (
        <Button type="button" variant="outline" size="sm" onClick={() => void test()} data-testid="button-push-test">
          {t("Send a test", "Enviar una prueba")}
        </Button>
      )}
      {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
    </div>
  )
}

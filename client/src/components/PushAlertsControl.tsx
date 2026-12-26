import { useEffect, useState } from "react"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { apiRequest } from "@/lib/queryClient"
import { isIosBrowser } from "@/lib/pwa"

// Weather warnings on this device, by browser push (the open Web Push standard).
// Shows "Coming soon" until the server has push keys, or where the browser can't do push.

type State = "loading" | "unavailable" | "ios-install" | "blocked" | "off" | "on"

const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + "=".repeat((4 - base64.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/")
  const raw = atob(padded)
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)))
}

export function PushAlertsControl({ spanish = false }: { spanish?: boolean }) {
  const t = (en: string, es: string) => spanish ? es : en
  const [state, setState] = useState<State>("loading")
  const [key, setKey] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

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
      setState(subscription ? "on" : "off")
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
      const res = await apiRequest("POST", "/api/push/subscribe", subscription.toJSON())
      if (!res.ok) throw new Error(`subscribe ${res.status}`)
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
    } finally {
      setBusy(false)
    }
  }

  const test = async () => {
    setMessage(null)
    const res = await apiRequest("POST", "/api/push/test").catch(() => null)
    setMessage(res?.ok ? t("Test sent. It should appear in a moment.", "Prueba enviada. Debería aparecer en un momento.")
      : t("Couldn't send a test right now.", "No se pudo enviar una prueba ahora."))
  }

  const comingSoon = state === "loading" || state === "unavailable"
  return (
    <div className="space-y-2" data-testid="push-alerts-control">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <Label htmlFor="push-notif" className="flex items-center gap-2 text-sm font-medium">
            {t("Weather warnings on this device", "Avisos del tiempo en este dispositivo")}
            {comingSoon && <Badge variant="secondary" className="text-[10px] font-medium">{t("Coming soon", "Próximamente")}</Badge>}
          </Label>
          <p id="push-notif-help" className="text-xs text-muted-foreground">
            {t("Severe and extreme warnings for your place, from the National Weather Service.",
               "Avisos graves y extremos para tu lugar, del Servicio Nacional de Meteorología.")}
          </p>
        </div>
        <Switch
          id="push-notif"
          checked={state === "on"}
          disabled={busy || state !== "on" && state !== "off"}
          onCheckedChange={on => void (on ? turnOn() : turnOff())}
          aria-describedby="push-notif-help"
          data-testid="switch-push-notifications"
        />
      </div>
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

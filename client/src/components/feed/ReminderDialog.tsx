import { useEffect, useId, useState } from "react"
import { Bell, CalendarPlus } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { apiRequest } from "@/lib/queryClient"
import { downloadCalendarFile, pushOnThisDevice } from "@/lib/feed-actions"
import { formatMoment, REMINDER_LABELS, type CalendarFileEvent, type Lang, type ReminderChoice, type ReminderOption } from "@shared/feed-cards"

// "Remind me" on a feed card: the reader picks a time, then gets it as a phone alert (when alerts are
// on for this device) or as a calendar event with an alarm. Nothing is set until they choose.

export type ReminderItem = {
  itemId: string
  title: string
  /** One line under the title in the alert: when and where, as the source posted it. */
  body: string
  /** Where the alert opens: a citiz.ai path or the official page. */
  url: string
  calendar: CalendarFileEvent
}

export default function ReminderDialog({ open, onOpenChange, item, options, timeZone, lang, preferred }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: ReminderItem
  options: ReminderOption[]
  timeZone: string
  lang: Lang
  preferred?: ReminderChoice
}) {
  const t = (en: string, es: string) => lang === "es" ? es : en
  const groupId = useId()
  const [choice, setChoice] = useState<ReminderChoice | null>(null)
  const [push, setPush] = useState<"checking" | "on" | "off">("checking")
  const [existing, setExisting] = useState<Date | null>(null)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)
  const selected = options.find(o => o.id === choice) ?? options.find(o => o.id === preferred) ?? options[0]

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setStatus("")
    setChoice(null)
    setPush("checking")
    ;(async () => {
      const on = await pushOnThisDevice()
      if (cancelled) return
      setPush(on ? "on" : "off")
      if (!on) return
      const saved = await fetch("/api/push/reminders", { credentials: "include" }).then(r => r.ok ? r.json() : []).catch(() => [])
      const mine = Array.isArray(saved) ? saved.find((r: { itemId: string }) => r.itemId === item.itemId) : null
      if (!cancelled) setExisting(mine ? new Date(mine.sendAt) : null)
    })()
    return () => { cancelled = true }
  }, [open, item.itemId])

  const when = (at: Date) => formatMoment(at, timeZone, lang)

  const addToCalendar = () => {
    if (!selected) return
    downloadCalendarFile(item.calendar, selected.at)
    setStatus(t(`Calendar file downloaded, with a reminder ${when(selected.at)}. Open it to add it to your calendar.`,
      `Archivo de calendario descargado, con un recordatorio el ${when(selected.at)}. Ábrelo para añadirlo a tu calendario.`))
  }

  const setPhoneReminder = async () => {
    if (!selected) return
    setBusy(true)
    try {
      await apiRequest("POST", "/api/push/reminders", { itemId: item.itemId, title: item.title.slice(0, 200), body: item.body.slice(0, 300), url: item.url, sendAt: selected.at.toISOString() })
      setExisting(selected.at)
      setStatus(t(`Reminder set for ${when(selected.at)}. It comes to your devices with alerts on.`, `Recordatorio para el ${when(selected.at)}. Llega a tus dispositivos con alertas activadas.`))
    } catch {
      setStatus(t("Couldn't set the reminder. Try again, or add it to your calendar.", "No se pudo crear el recordatorio. Inténtalo de nuevo o añádelo a tu calendario."))
    } finally {
      setBusy(false)
    }
  }

  const removeReminder = async () => {
    setBusy(true)
    try {
      await apiRequest("DELETE", `/api/push/reminders/${encodeURIComponent(item.itemId)}`)
      setExisting(null)
      setStatus(t("Reminder removed.", "Recordatorio eliminado."))
    } catch {
      setStatus(t("Couldn't remove the reminder. Try again.", "No se pudo eliminar el recordatorio. Inténtalo de nuevo."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("Close", "Cerrar")} className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#0A3161] dark:text-[#8fb0e0]" aria-hidden="true" />
            {t("Remind me", "Recuérdame")}
          </DialogTitle>
          <DialogDescription>{item.title}</DialogDescription>
        </DialogHeader>

        {options.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("It's too late to set a reminder for this one.", "Ya es tarde para un recordatorio de este.")}</p>
        ) : (<>
          <RadioGroup value={selected?.id} onValueChange={value => setChoice(value as ReminderChoice)} aria-label={t("When", "Cuándo")} className="gap-2">
            {options.map(option => {
              const id = `${groupId}-${option.id}`
              return (
                <Label key={option.id} htmlFor={id}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 has-[[data-state=checked]]:border-[#0A3161] has-[[data-state=checked]]:bg-[#0A3161]/[0.04] dark:has-[[data-state=checked]]:border-[#8fb0e0]">
                  <RadioGroupItem id={id} value={option.id} />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">{REMINDER_LABELS[option.id][lang]}</span>
                    <span className="text-xs font-normal text-muted-foreground">{when(option.at)}</span>
                  </span>
                </Label>
              )
            })}
          </RadioGroup>

          {existing && (
            <p className="text-sm text-foreground">
              {t(`Reminder set for ${when(existing)}.`, `Recordatorio para el ${when(existing)}.`)}{" "}
              <button type="button" onClick={removeReminder} disabled={busy} className="font-medium text-[#B31942] underline underline-offset-2 dark:text-[#f07a93]">
                {t("Remove it", "Eliminarlo")}
              </button>
            </p>
          )}

          <p className="text-xs text-muted-foreground">
            {push === "on"
              ? t("Comes as a phone alert, since alerts are on for this device. You can also add it to your calendar.", "Llega como alerta en el teléfono, porque las alertas están activadas en este dispositivo. También puedes añadirlo a tu calendario.")
              : push === "off"
                ? t("Adds it to your calendar with an alarm. To get reminders as phone alerts, turn on alerts in Settings.", "Lo añade a tu calendario con una alarma. Para recibir recordatorios como alertas en el teléfono, activa las alertas en Configuración.")
                : t("Checking alerts on this device…", "Comprobando las alertas en este dispositivo…")}
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button type="button" variant={push === "on" ? "outline" : "default"} onClick={addToCalendar} className={push === "on" ? "" : "sm:col-span-2"}>
              <CalendarPlus aria-hidden="true" />
              {t("Add to calendar", "Añadir al calendario")}
            </Button>
            {push === "on" && (
              <Button type="button" onClick={setPhoneReminder} disabled={busy} className="bg-[#B31942] text-white hover:bg-[#B31942]/90 dark:bg-[#f07a93] dark:text-[#0A131F]">
                <Bell aria-hidden="true" />
                {t("Set reminder", "Crear recordatorio")}
              </Button>
            )}
          </div>
        </>)}
        <p role="status" aria-live="polite" className="min-h-[1.25rem] text-sm text-foreground">{status}</p>
      </DialogContent>
    </Dialog>
  )
}

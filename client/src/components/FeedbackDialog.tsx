import { useEffect, useId, useState } from "react"
import { Check, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

/** Citizai's own feedback form: no extra sign-in. Sent to the team (Trello) and, with emails,
 *  phone numbers and names removed, posted as a public issue on Citizai's GitHub. */
export default function FeedbackDialog({ open, onOpenChange, language }: { open: boolean; onOpenChange: (open: boolean) => void; language?: string | null }) {
  const t = (en: string, es: string) => (language === "es" ? es : en)
  const id = useId()
  const [message, setMessage] = useState("")
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle")
  const [error, setError] = useState("")

  useEffect(() => { if (open && state === "sent") { setState("idle"); setMessage(""); setEmail("") } }, [open])

  const send = async (event: React.FormEvent) => {
    event.preventDefault()
    setState("sending")
    setError("")
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, email, page: window.location.pathname }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || String(res.status))
      setState("sent")
    } catch (err) {
      setState("idle")
      setError(err instanceof Error && !/^\d+$/.test(err.message) ? err.message : t("Your feedback couldn't be sent. Email context@pasquines.us instead.", "No se pudo enviar. Escribe a context@pasquines.us."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="feedback-dialog" lang={language === "es" ? "es" : "en"}>
        <DialogHeader>
          <DialogTitle>{t("Send feedback", "Enviar comentarios")}</DialogTitle>
          <DialogDescription>
            {t("Tell us what's working, what's confusing or what's broken. The Citizai team reads every message.",
               "Cuéntanos qué funciona, qué confunde o qué está roto. El equipo de Citizai lee cada mensaje.")}
          </DialogDescription>
        </DialogHeader>
        {state === "sent" ? (
          <div className="space-y-4" role="status">
            <p className="flex items-center gap-2 text-sm font-medium"><Check className="h-4 w-4 text-[#0A3161] dark:text-blue-300" aria-hidden="true" />{t("Thanks! Your feedback reached the team.", "¡Gracias! Tus comentarios llegaron al equipo.")}</p>
            <DialogFooter><Button type="button" onClick={() => onOpenChange(false)}>{t("Close", "Cerrar")}</Button></DialogFooter>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-message`}>{t("Your feedback", "Tus comentarios")}</Label>
              <Textarea id={`${id}-message`} rows={6} maxLength={2000} required minLength={3} value={message} onChange={e => setMessage(e.target.value)} data-testid="feedback-message" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-email`}>{t("Email, if you'd like a reply (optional)", "Correo, si quieres respuesta (opcional)")}</Label>
              <Input id={`${id}-email`} type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <p className="text-xs text-muted-foreground">
              {t("Your message is posted publicly as an issue on Citizai's GitHub, with email addresses, phone numbers and names removed. Your reply address is never posted. We include the page you're on. Leave out private details.",
                 "Tu mensaje se publica como un reporte público en el GitHub de Citizai, sin direcciones de correo, teléfonos ni nombres. Tu correo para responderte nunca se publica. Incluimos la página en la que estás. No incluyas datos privados.")}
            </p>
            {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>{t("Cancel", "Cancelar")}</Button>
              <Button type="submit" disabled={state === "sending" || message.trim().length < 3} data-testid="feedback-send">
                {state === "sending" && <Loader2 className="animate-spin" aria-hidden="true" />}
                {t("Send", "Enviar")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

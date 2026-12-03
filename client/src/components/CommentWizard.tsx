import { useEffect, useId, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Check, Copy, ExternalLink } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"

// A step-by-step helper for writing a public comment. It only arranges the reader's
// own answers into a comment: no AI, nothing added. Tips come from regulations.gov's
// "Public Comment on Federal Regulations" guide.
const GUIDE_URL = "https://www.regulations.gov/assets/files/Public-Comment-on-Federal-Regulations_Final.pdf"
const FAQ_URL = "https://www.regulations.gov/faq"

export type Stance = "support" | "oppose" | "changes" | "concerns"
export type Role = "resident" | "worker" | "business" | "parent" | "student" | "other"

const ROLES: Array<{ id: Role; en: string; es: string }> = [
  { id: "resident", en: "a resident", es: "residente" },
  { id: "worker", en: "a worker", es: "trabajador o trabajadora" },
  { id: "business", en: "a business owner", es: "dueño o dueña de un negocio" },
  { id: "parent", en: "a parent", es: "madre o padre" },
  { id: "student", en: "a student", es: "estudiante" },
  { id: "other", en: "Other", es: "Otro" },
]

export function assembleComment(input: {
  title: string; kind?: string | null; stance: Stance; role: Role; place?: string; impact: string; ask: string
}, language: "en" | "es" = "en"): string {
  const place = input.place?.trim()
  const impact = input.impact.trim()
  const ask = input.ask.trim()
  const role = ROLES.find(r => r.id === input.role)
  if (language === "es") {
    const who = input.role === "other"
      ? (place ? `Vivo en ${place}.` : "")
      : `Soy ${role?.es}${place ? ` en ${place}` : ""}.`
    const stance = { support: "Apoyo esta medida.", oppose: "Me opongo a esta medida.", changes: "Apoyaría esta medida con cambios.", concerns: "Tengo preocupaciones sobre esta medida." }[input.stance]
    return [`Re: ${input.title}`, [who, stance].filter(Boolean).join(" "), impact, ask, "Gracias por considerar mi comentario."].filter(Boolean).join("\n\n")
  }
  const kind = (input.kind || "proposal").toLowerCase()
  const who = input.role === "other"
    ? (place ? `I live in ${place}.` : "")
    : `I am ${role?.en}${place ? ` in ${place}` : ""}.`
  const stance = { support: `I support this ${kind}.`, oppose: `I oppose this ${kind}.`, changes: `I would support this ${kind} with changes.`, concerns: `I have concerns about this ${kind}.` }[input.stance]
  return [`Re: ${input.title}`, [who, stance].filter(Boolean).join(" "), impact, ask, "Thank you for considering my comment."].filter(Boolean).join("\n\n")
}

export default function CommentWizard({ open, onOpenChange, title, kind, commentUrl, place }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  kind?: string | null
  commentUrl: string
  place?: string | null
}) {
  const ui = useInterfaceCopy()
  const lang: "en" | "es" = ui("en", "es") === "es" ? "es" : "en"
  const id = useId()
  const [step, setStep] = useState(0)
  const [stance, setStance] = useState<Stance | null>(null)
  const [role, setRole] = useState<Role>("resident")
  const [where, setWhere] = useState(place ?? "")
  const [impact, setImpact] = useState("")
  const [ask, setAsk] = useState("")
  const [draft, setDraft] = useState("")
  const [copied, setCopied] = useState(false)

  useEffect(() => { if (open) { setStep(0); setCopied(false) } }, [open])
  useEffect(() => { setWhere(place ?? "") }, [place])

  const steps = [ui("Where you stand", "Tu postura"), ui("How it affects you", "Cómo te afecta"), ui("What you'd ask for", "Qué pedirías"), ui("Review", "Revisar")]
  const canNext = step === 0 ? !!stance : step === 1 ? impact.trim().length > 0 : true

  const next = () => {
    if (step === 2) setDraft(assembleComment({ title, kind, stance: stance!, role, place: where, impact, ask }, lang))
    setStep(s => Math.min(s + 1, steps.length - 1))
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(draft); setCopied(true) } catch { setCopied(false) }
  }
  const copyAndOpen = async () => {
    await copy()
    // Counts that the wizard was used; nothing about the comment is sent.
    fetch("/api/comment-drafts", { method: "POST", credentials: "include" }).catch(() => {})
    window.open(commentUrl, "_blank", "noopener,noreferrer")
  }

  const stances: Array<{ id: Stance; label: string }> = [
    { id: "support", label: ui("I support it", "La apoyo") },
    { id: "oppose", label: ui("I oppose it", "Me opongo") },
    { id: "changes", label: ui("I'd support it with changes", "La apoyaría con cambios") },
    { id: "concerns", label: ui("I have concerns", "Tengo preocupaciones") },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-y-auto" data-testid="comment-wizard">
        <DialogHeader>
          <DialogTitle>{ui("Write your comment", "Escribe tu comentario")}</DialogTitle>
          <DialogDescription className="line-clamp-2">{title}</DialogDescription>
        </DialogHeader>

        <ol className="flex gap-1.5" aria-label={ui("Steps", "Pasos")}>
          {steps.map((label, i) => (
            <li key={label} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-[#0A3161] dark:bg-[#8fb0e0]" : "bg-muted"}`} aria-current={i === step ? "step" : undefined}>
              <span className="sr-only">{label}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm font-medium" aria-live="polite">{ui(`Step ${step + 1} of 4: `, `Paso ${step + 1} de 4: `)}{steps[step]}</p>

        {step === 0 && (
          <fieldset className="space-y-2">
            <legend className="sr-only">{steps[0]}</legend>
            {stances.map(option => (
              <label key={option.id} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 text-sm ${stance === option.id ? "border-[#0A3161] bg-[#0A3161]/5 dark:border-[#8fb0e0]" : ""}`}>
                <input type="radio" name={`${id}-stance`} value={option.id} checked={stance === option.id} onChange={() => setStance(option.id)} className="h-4 w-4 accent-[#0A3161]" />
                {option.label}
              </label>
            ))}
          </fieldset>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-role`}>{ui("You're writing as", "Escribes como")}</Label>
                <select id={`${id}-role`} value={role} onChange={e => setRole(e.target.value as Role)} className="min-h-10 w-full rounded-md border bg-background px-2 text-sm">
                  {ROLES.map(r => <option key={r.id} value={r.id}>{r.id === "other" ? ui("Other", "Otro") : lang === "es" ? r.es : r.en.replace(/^an? /, "")}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-where`}>{ui("Where (optional)", "Dónde (opcional)")}</Label>
                <Input id={`${id}-where`} value={where} onChange={e => setWhere(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-impact`}>{ui("In your own words, how would this affect you, your family or your community?", "En tus palabras, ¿cómo te afectaría a ti, a tu familia o a tu comunidad?")}</Label>
              <Textarea id={`${id}-impact`} rows={6} value={impact} onChange={e => setImpact(e.target.value)} />
              <p className="text-xs text-muted-foreground">{ui("Be specific: explain how it would affect a situation you know firsthand. It doesn't need to be technical.", "Sé específico: explica cómo afectaría una situación que conoces de primera mano. No tiene que ser técnico.")}</p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-ask`}>{ui("What should the agency do? (optional)", "¿Qué debería hacer la agencia? (opcional)")}</Label>
            <Textarea id={`${id}-ask`} rows={5} value={ask} onChange={e => setAsk(e.target.value)} />
            <p className="text-xs text-muted-foreground">{ui("You can suggest a different way to handle the problem, one the agency may not have considered.", "Puedes sugerir otra forma de atender el problema, una que la agencia quizás no ha considerado.")}</p>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-2">
            <Label htmlFor={`${id}-draft`}>{ui("Your comment. Edit anything before you send it.", "Tu comentario. Edita lo que quieras antes de enviarlo.")}</Label>
            <Textarea id={`${id}-draft`} rows={12} value={draft} onChange={e => { setDraft(e.target.value); setCopied(false) }} className="text-sm" />
            <p className="text-xs text-muted-foreground">
              {ui("Agencies may publish comments for anyone to read, so leave out private details. Sending many identical comments isn't likely to persuade more than sending one.", "Las agencias pueden publicar los comentarios para que cualquiera los lea, así que no incluyas datos privados. Enviar muchos comentarios idénticos probablemente no convence más que enviar uno.")}{" "}
              <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{ui("Regulations.gov guide", "Guía de Regulations.gov")}</a>
              {" · "}
              <a href={FAQ_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">FAQ</a>
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => step === 0 ? onOpenChange(false) : setStep(s => s - 1)}>
            {step === 0 ? ui("Cancel", "Cancelar") : ui("Back", "Atrás")}
          </Button>
          {step < 3 ? (
            <Button type="button" onClick={next} disabled={!canNext} data-testid="comment-wizard-next">{ui("Next", "Siguiente")}</Button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={copy} data-testid="comment-wizard-copy">
                {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copied ? ui("Copied", "Copiado") : ui("Copy", "Copiar")}
              </Button>
              <Button type="button" onClick={copyAndOpen} disabled={!draft.trim()} data-testid="comment-wizard-open">
                {ui("Copy and open the comment page", "Copiar y abrir la página de comentarios")}
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">{ui("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

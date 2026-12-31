import { useEffect, useRef, useState } from "react"
import { AiOffNote, useAiOff } from "@/lib/ai-off"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Check, Copy, ExternalLink, Sparkles } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"
import { civicPrompt } from "@/lib/assistant-prompts"
import { externalAssistants, type ExternalAssistant } from "@shared/ai-assistants"

interface AskYourAIModalProps {
  isOpen: boolean
  onClose: () => void
  userLanguage?: string
  userLocation?: { city: string; state: string }
  interests?: string[]
  about?: string
  preferred?: ExternalAssistant | null
  /** From a feed card: the item's own text, which the reader can edit. Nothing about them is added unless they choose. */
  initialQuestion?: string
}

const STARTERS: Array<[string, string]> = [
  ["How do I register to vote, and what are the next deadlines?", "¿Cómo me registro para votar y cuáles son las próximas fechas límite?"],
  ["When does my legislature meet, and how can I testify or comment?", "¿Cuándo se reúne mi legislatura y cómo puedo testificar o comentar?"],
  ["How do I report a pothole, outage or other public problem?", "¿Cómo reporto un bache, una avería u otro problema público?"],
  ["How do I comment on a proposed federal rule that affects me?", "¿Cómo comento sobre una regla federal propuesta que me afecta?"],
  ["Who represents me, and how do I contact them?", "¿Quién me representa y cómo lo contacto?"],
  ["What public meetings are coming up near me?", "¿Qué reuniones públicas se acercan donde vivo?"],
]

/** The question wrapped with place, date and answer guidance. */
export function buildPrompt(question: string, place: string | undefined, spanish: boolean, today = new Date(), interests: string[] = [], about?: string) {
  return civicPrompt(question, { place, spanish, today, interests, about })
}

const ASSISTANTS = (Object.keys(externalAssistants) as ExternalAssistant[]).map(id => ({ id, ...externalAssistants[id] }))

export default function AskYourAIModal({ isOpen, onClose, userLanguage = "en", userLocation, interests = [], about, preferred, initialQuestion }: AskYourAIModalProps) {
  const aiOff = useAiOff()
  const ui = useInterfaceCopy()
  const spanish = userLanguage === "es"
  const [question, setQuestion] = useState("")
  const [includeTown, setIncludeTown] = useState(false)
  const itemMode = !!initialQuestion
  const lastItem = useRef(false)
  useEffect(() => {
    if (!isOpen) return
    if (initialQuestion) { setQuestion(initialQuestion); setIncludeTown(false) }
    else if (lastItem.current) setQuestion("")
    lastItem.current = !!initialQuestion
  }, [isOpen, initialQuestion])
  const place = (userLocation ? [userLocation.city, userLocation.state].filter(Boolean).join(", ") : "") || undefined
  const ready = question.trim().length >= 3
  const prompt = !ready ? ""
    : itemMode ? civicPrompt(question, { place: includeTown ? place : undefined, spanish, today: new Date() })
    : buildPrompt(question, place, spanish, new Date(), interests, about)
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch { /* Clipboard blocked; the preview can still be selected. */ }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent closeLabel={ui("Close", "Cerrar")} className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#0A3161]" aria-hidden="true" />
            {ui("Ask your AI", "Pregunta a tu IA")}
          </DialogTitle>
          <DialogDescription>
            {itemMode ? ui(
              "Opens the assistant you already use with this text. You can change it first. Nothing about you is added unless you choose.",
              "Abre el asistente que ya usas con este texto. Puedes cambiarlo antes. No se añade nada sobre ti a menos que lo elijas.",
            ) : ui(
              "Write a civic question and open it in the assistant you already use. We add your place and ask for official sources.",
              "Escribe una pregunta cívica y ábrela en el asistente que ya usas. Añadimos tu lugar y pedimos fuentes oficiales.",
            )}
          </DialogDescription>
        </DialogHeader>
        {aiOff ? <AiOffNote spanish={userLanguage === "es"} /> : (<>

        <div className="space-y-2">
          <Label htmlFor="ask-ai-question">{itemMode ? ui("What your AI gets", "Lo que recibe tu IA") : ui("Your question", "Tu pregunta")}</Label>
          <Textarea
            id="ask-ai-question"
            rows={itemMode ? 7 : 3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={ui("Ask a civic question…", "Haz una pregunta cívica…")}
          />
          {itemMode ? (place && (
            <div className="flex items-center gap-2 pt-1">
              <Checkbox id="ask-ai-town" checked={includeTown} onCheckedChange={value => setIncludeTown(value === true)} />
              <Label htmlFor="ask-ai-town" className="text-sm font-normal">{ui(`Add my town from my profile (${place})`, `Añadir mi pueblo o ciudad de mi perfil (${place})`)}</Label>
            </div>
          )) : (
          <div className="flex flex-wrap gap-1.5" aria-label={ui("Example questions", "Preguntas de ejemplo")}>
            {STARTERS.map(([en, es]) => (
              <button
                key={en}
                type="button"
                onClick={() => setQuestion(spanish ? es : en)}
                className="rounded-md border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-[#0A3161]/40 hover:text-foreground"
              >
                {spanish ? es : en}
              </button>
            ))}
          </div>
          )}
        </div>

        <div className="space-y-2 pt-1">
          <p className="text-sm font-medium">{ui("Open in", "Abrir en")}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ASSISTANTS.map(({ id, name, url }) => (
              <Button key={name} asChild={ready} variant={id === preferred ? "default" : "outline"} disabled={!ready} className="w-full">
                {ready ? (
                  <a href={url(prompt)} target="_blank" rel="noopener noreferrer" aria-label={ui(`Ask ${name} (opens in a new tab)`, `Preguntar a ${name} (se abre en una pestaña nueva)`)}>
                    {name}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span>{name}</span>
                )}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="sm" disabled={!ready} onClick={copy} className="text-muted-foreground">
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copied ? ui("Copied", "Copiado") : ui("Copy for another AI", "Copiar para otra IA")}
            </Button>
          </div>
          {ready && (
            <details className="rounded-md border bg-muted/40 px-3 py-2 text-xs">
              <summary className="cursor-pointer font-medium text-muted-foreground">{ui("What we'll send", "Lo que enviaremos")}</summary>
              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-sans text-muted-foreground">{prompt}</pre>
            </details>
          )}
          <p className="text-xs text-muted-foreground">
            {ui(
              "Answers come from that service, not Citizai. Check them against the official source.",
              "Las respuestas vienen de ese servicio, no de Citizai. Compáralas con la fuente oficial.",
            )}
          </p>
        </div>
        </>)}
      </DialogContent>
    </Dialog>
  )
}

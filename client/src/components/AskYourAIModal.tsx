import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { ExternalLink, Sparkles } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"

interface AskYourAIModalProps {
  isOpen: boolean
  onClose: () => void
  userLanguage?: string
  userLocation?: { city: string; state: string }
}

// Open the reader's own assistant with the question filled in. Citizai runs no
// chat model of its own, so questions cost us nothing and stay in the reader's account.
export const ASSISTANTS = [
  { name: "ChatGPT", url: (q: string) => `https://chatgpt.com/?q=${encodeURIComponent(q)}` },
  { name: "Claude", url: (q: string) => `https://claude.ai/new?q=${encodeURIComponent(q)}` },
  { name: "Perplexity", url: (q: string) => `https://www.perplexity.ai/search?q=${encodeURIComponent(q)}` },
] as const

const STARTERS: Array<[string, string]> = [
  ["How do I register to vote?", "¿Cómo me registro para votar?"],
  ["What does my local legislature do, and when does it meet?", "¿Qué hace mi legislatura local y cuándo se reúne?"],
  ["How can I report a pothole or other public issue?", "¿Cómo puedo reportar un bache u otro problema público?"],
  ["How do I submit a public comment on a proposed rule?", "¿Cómo envío un comentario público sobre una regla propuesta?"],
  ["How do I contact my representative?", "¿Cómo contacto a mi representante?"],
]

/** Wraps the question so any assistant answers for the right place, with official sources. */
export function buildPrompt(question: string, place: string | undefined, spanish: boolean) {
  const where = place ? (spanish ? ` Vivo en ${place}.` : ` I live in ${place}.`) : ""
  return spanish
    ? `${question.trim()}${where} Responde en español, en lenguaje sencillo y sin tomar partido, y enlaza a las fuentes oficiales del gobierno que uses.`
    : `${question.trim()}${where} Answer in plain language without taking sides, and link to the official government sources you rely on.`
}

export default function AskYourAIModal({ isOpen, onClose, userLanguage = "en", userLocation }: AskYourAIModalProps) {
  const ui = useInterfaceCopy()
  const spanish = userLanguage === "es"
  const [question, setQuestion] = useState("")
  const place = userLocation ? [userLocation.city, userLocation.state].filter(Boolean).join(", ") : undefined
  const ready = question.trim().length >= 3

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent closeLabel={ui("Close", "Cerrar")} className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#0A3161]" aria-hidden="true" />
            {ui("Ask your AI", "Pregunta a tu IA")}
          </DialogTitle>
          <DialogDescription>
            {ui(
              "Write a civic question and open it in the assistant you already use. We add your place and ask for official sources.",
              "Escribe una pregunta cívica y ábrela en el asistente que ya usas. Añadimos tu lugar y pedimos fuentes oficiales.",
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="ask-ai-question">{ui("Your question", "Tu pregunta")}</Label>
          <Textarea
            id="ask-ai-question"
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={ui("Ask a civic question…", "Haz una pregunta cívica…")}
          />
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
        </div>

        <div className="space-y-2 pt-1">
          <p className="text-sm font-medium">{ui("Open in", "Abrir en")}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {ASSISTANTS.map(({ name, url }) => (
              <Button key={name} asChild={ready} variant="outline" disabled={!ready} className="w-full">
                {ready ? (
                  <a href={url(buildPrompt(question, place, spanish))} target="_blank" rel="noopener noreferrer" aria-label={ui(`Ask ${name} (opens in a new tab)`, `Preguntar a ${name} (se abre en una pestaña nueva)`)}>
                    {name}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span>{name}</span>
                )}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {ui(
              "Answers come from that service, not Citizai. Check them against the official source.",
              "Las respuestas vienen de ese servicio, no de Citizai. Compáralas con la fuente oficial.",
            )}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Check, Copy, ExternalLink, Sparkles } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"
import { locationJurisdiction } from "@shared/legislation"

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
  ["How do I register to vote, and what are the next deadlines?", "¿Cómo me registro para votar y cuáles son las próximas fechas límite?"],
  ["When does my legislature meet, and how can I testify or comment?", "¿Cuándo se reúne mi legislatura y cómo puedo testificar o comentar?"],
  ["How do I report a pothole, outage or other public problem?", "¿Cómo reporto un bache, una avería u otro problema público?"],
  ["How do I comment on a proposed federal rule that affects me?", "¿Cómo comento sobre una regla federal propuesta que me afecta?"],
  ["Who represents me, and how do I contact them?", "¿Quién me representa y cómo lo contacto?"],
  ["What public meetings are coming up near me?", "¿Qué reuniones públicas se acercan donde vivo?"],
]

const TERRITORIES = new Set(["pr", "vi", "gu", "mp", "as"])

/**
 * Turns a question into a prompt any assistant can answer well: who's asking,
 * where, as of when, and what a useful civic answer includes.
 */
export function buildPrompt(question: string, place: string | undefined, spanish: boolean, today = new Date()) {
  const jurisdiction = place ? locationJurisdiction(place) : null
  const territory = !!jurisdiction && TERRITORIES.has(jurisdiction)
  const date = today.toLocaleDateString(spanish ? "es-US" : "en-US", { month: "long", day: "numeric", year: "numeric" })
  const lines = spanish ? [
    question.trim(),
    "",
    "Contexto:",
    place && `- Vivo en ${place}${territory ? ", un territorio de EE. UU." : ""}.`,
    `- Hoy es ${date}.`,
    "",
    "Cómo responder:",
    place && `- Responde específicamente para ${place}.${territory ? " Si las reglas de los territorios difieren de las de los estados, dilo." : ""}`,
    "- Usa fuentes oficiales del gobierno (agencias, legislatura, tribunales, oficinas electorales) y enlaza cada una.",
    "- Incluye fechas límite, requisitos y los pasos concretos que puedo dar, y a quién contactar.",
    "- Si algo pudo haber cambiado recientemente o no estás seguro, dilo y dime dónde confirmarlo.",
    "- Mantente imparcial: explica opciones y argumentos sin decirme qué apoyar.",
    "- Usa lenguaje sencillo y responde en español.",
  ] : [
    question.trim(),
    "",
    "Context:",
    place && `- I live in ${place}${territory ? ", a U.S. territory" : ""}.`,
    `- Today is ${date}.`,
    "",
    "How to answer:",
    place && `- Answer for ${place} specifically.${territory ? " Where rules for U.S. territories differ from the states, say so." : ""}`,
    "- Rely on official government sources (agencies, legislature, courts, election offices) and link to each one you use.",
    "- Include deadlines, eligibility rules and the concrete steps I can take, plus who to contact.",
    "- If something may have changed recently or you aren't sure, say so and tell me where to confirm it.",
    "- Stay nonpartisan: explain options and arguments without telling me what to support.",
    "- Use plain language.",
  ]
  return lines.filter((line): line is string => typeof line === "string").join("\n")
}

export default function AskYourAIModal({ isOpen, onClose, userLanguage = "en", userLocation }: AskYourAIModalProps) {
  const ui = useInterfaceCopy()
  const spanish = userLanguage === "es"
  const [question, setQuestion] = useState("")
  const place = (userLocation ? [userLocation.city, userLocation.state].filter(Boolean).join(", ") : "") || undefined
  const ready = question.trim().length >= 3
  const prompt = ready ? buildPrompt(question, place, spanish) : ""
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
      </DialogContent>
    </Dialog>
  )
}

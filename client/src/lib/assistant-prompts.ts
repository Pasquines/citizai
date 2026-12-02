import { locationJurisdiction } from "@shared/legislation"
import { externalAssistants, type ExternalAssistant } from "@shared/ai-assistants"

const TERRITORIES = new Set(["pr", "vi", "gu", "mp", "as"])

type PromptOptions = {
  place?: string
  spanish?: boolean
  interests?: string[]
  /** What the reader wrote about themselves in Settings. */
  about?: string
  today?: Date
  /** "answer" for questions; "write" for drafts such as letters and petitions. */
  mode?: "answer" | "write"
}

/**
 * Wraps a civic request so any assistant answers it well: who is asking, where,
 * as of when, and what a useful, sourced, nonpartisan answer includes.
 */
export function civicPrompt(request: string, { place, spanish = false, interests = [], about, today = new Date(), mode = "answer" }: PromptOptions = {}) {
  const where = place?.trim() || undefined
  const territory = !!where && TERRITORIES.has(locationJurisdiction(where) ?? "")
  const date = today.toLocaleDateString(spanish ? "es-US" : "en-US", { month: "long", day: "numeric", year: "numeric" })
  const topics = interests.slice(0, 6).join(", ")
  const lines: Array<string | false | undefined> = spanish ? [
    request.trim(),
    "",
    "Contexto:",
    where && `- Vivo en ${where}${territory ? ", un territorio de EE. UU." : ""}.`,
    topics && `- Me interesan: ${topics}.`,
    about?.trim() && `- Sobre mí: ${about.trim().slice(0, 500)}`,
    `- Hoy es ${date}.`,
    "",
    mode === "write" ? "Cómo escribirlo:" : "Cómo responder:",
    where && `- Hazlo específico para ${where}.${territory ? " Si las reglas de los territorios difieren de las de los estados, dilo." : ""}`,
    ...(mode === "write" ? [
      "- Sé concreto, respetuoso y breve, con una petición clara.",
      "- Verifica cualquier dato o ley que menciones con fuentes oficiales y enlázalas aparte para que pueda revisarlas.",
      "- No inventes datos personales ni citas; deja espacios marcados para lo que yo deba completar.",
    ] : [
      "- Usa fuentes oficiales del gobierno (agencias, legislatura, tribunales, oficinas electorales) y enlaza cada una.",
      "- Incluye fechas límite, requisitos y los pasos concretos que puedo dar, y a quién contactar.",
      "- Si algo pudo haber cambiado recientemente o no estás seguro, dilo y dime dónde confirmarlo.",
    ]),
    "- Mantente imparcial: explica opciones y argumentos sin decirme qué apoyar.",
    "- Usa lenguaje sencillo y responde en español.",
  ] : [
    request.trim(),
    "",
    "Context:",
    where && `- I live in ${where}${territory ? ", a U.S. territory" : ""}.`,
    topics && `- Topics I care about: ${topics}.`,
    about?.trim() && `- About me: ${about.trim().slice(0, 500)}`,
    `- Today is ${date}.`,
    "",
    mode === "write" ? "How to write it:" : "How to answer:",
    where && `- Make it specific to ${where}.${territory ? " Where rules for U.S. territories differ from the states, say so." : ""}`,
    ...(mode === "write" ? [
      "- Be concrete, respectful and brief, with one clear ask.",
      "- Check any facts or laws you mention against official sources and list those links separately so I can review them.",
      "- Don't invent personal details or quotes; leave marked blanks for anything I need to fill in.",
    ] : [
      "- Rely on official government sources (agencies, legislature, courts, election offices) and link to each one you use.",
      "- Include deadlines, eligibility rules and the concrete steps I can take, plus who to contact.",
      "- If something may have changed recently or you aren't sure, say so and tell me where to confirm it.",
    ]),
    "- Stay nonpartisan: explain options and arguments without telling me what to support.",
    "- Use plain language.",
  ]
  return lines.filter((line): line is string => typeof line === "string").join("\n")
}

export const impactRequest = (article: { title: string; summary?: string; url?: string; source?: string }, spanish = false) => spanish
  ? [`¿Cómo podría afectarme a mí y a mi comunidad esta noticia? Explica qué cambia, a quién afecta, cuándo, y qué puedo hacer si quiero participar.`, "", `Noticia: "${article.title}"${article.source ? ` (${article.source})` : ""}`, article.summary && `Resumen: ${article.summary}`, article.url && `Enlace: ${article.url}`].filter(Boolean).join("\n")
  : [`How could this news affect me and my community? Explain what changes, who it affects, when, and what I can do if I want to get involved.`, "", `Story: "${article.title}"${article.source ? ` (${article.source})` : ""}`, article.summary && `Summary: ${article.summary}`, article.url && `Link: ${article.url}`].filter(Boolean).join("\n")

export const factCheckRequest = (claim: string, spanish = false) => spanish
  ? `Verifica esta afirmación: "${claim.trim()}"\nCalifícala (cierta, mayormente cierta, engañosa, falsa o sin pruebas suficientes), explica por qué y cita las fuentes primarias que la confirman o desmienten.`
  : `Fact-check this claim: "${claim.trim()}"\nRate it (true, mostly true, misleading, false, or unproven), explain why, and cite the primary sources that confirm or contradict it.`

export const letterRequest = (input: { official: string; issue: string; context?: string; tone: string }, spanish = false) => spanish
  ? `Ayúdame a escribir una carta en tono ${input.tone} a ${input.official || "mi representante"} sobre: ${input.issue}.${input.context ? `\nMi situación: ${input.context}` : ""}\nMenos de 300 palabras, con asunto, una petición específica y cierre.`
  : `Help me write a ${input.tone} letter to ${input.official || "my representative"} about: ${input.issue}.${input.context ? `\nMy situation: ${input.context}` : ""}\nUnder 300 words, with a subject line, one specific ask, and a sign-off.`

export const petitionRequest = (input: { issue: string; goal?: string }, spanish = false) => spanish
  ? `Ayúdame a redactar una petición sobre: ${input.issue}.${input.goal ? `\nObjetivo: ${input.goal}` : ""}\nIncluye un título, un texto breve que explique el problema y a quién va dirigida, y un llamado a la acción. Sugiere a quién entregarla.`
  : `Help me draft a petition about: ${input.issue}.${input.goal ? `\nGoal: ${input.goal}` : ""}\nInclude a title, a short body explaining the problem and who it's addressed to, and a call to action. Suggest who should receive it.`

/** Opens the reader's assistant with the prompt. Call from a click so the browser allows the new tab. */
export function openInAssistant(assistant: ExternalAssistant, prompt: string) {
  window.open(externalAssistants[assistant].url(prompt), "_blank", "noopener,noreferrer")
}

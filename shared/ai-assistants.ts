/**
 * Where AI buttons send people: Citizai's own answers, the reader's own
 * assistant opened in a new tab with the prompt filled in, or nowhere ("none": No AI).
 */
export const aiAssistantIds = ["citizai", "chatgpt", "claude", "perplexity", "none"] as const;
export type AiAssistant = typeof aiAssistantIds[number];
export type ExternalAssistant = Exclude<AiAssistant, "citizai" | "none">;

/** The reader chose No AI: AI buttons are hidden and AI requests are refused. */
export const aiTurnedOff = (value: unknown) => value === "none";

export const externalAssistants: Record<ExternalAssistant, { name: string; url: (prompt: string) => string }> = {
  chatgpt: { name: "ChatGPT", url: q => `https://chatgpt.com/?q=${encodeURIComponent(q)}` },
  claude: { name: "Claude", url: q => `https://claude.ai/new?q=${encodeURIComponent(q)}` },
  perplexity: { name: "Perplexity", url: q => `https://www.perplexity.ai/search?q=${encodeURIComponent(q)}` },
};

/** The reader's own assistant, or null when they use Citizai's. */
export function ownAssistant(value: unknown): ExternalAssistant | null {
  return typeof value === "string" && value in externalAssistants ? value as ExternalAssistant : null;
}

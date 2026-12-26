import { useState } from "react"
import { Loader2 } from "lucide-react"

// Lets a newsroom or agency check its civic feed before sharing it: reads the feed through Citizai and lists
// what would go on the calendar and any problems. Nothing is saved.
// Named so it stays out of the dashboard resource library, which loads every components/Civic*.tsx file as a tool.

type CheckedItem = { id: string; title: string; kind: string | null; startsAt: string | null; deadline: string | null }
type CheckResult = { title: string | null; calendarEvents: number; items: CheckedItem[]; problems: string[] }

export function NewsroomFeedChecker({ spanish = false }: { spanish?: boolean }) {
  const t = (en: string, es: string) => (spanish ? es : en)
  const [url, setUrl] = useState("")
  const [state, setState] = useState<{ kind: "idle" } | { kind: "busy" } | { kind: "error"; message: string } | { kind: "done"; result: CheckResult }>({ kind: "idle" })

  const check = async () => {
    setState({ kind: "busy" })
    try {
      const res = await fetch("/api/civic-feed/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) return setState({ kind: "error", message: body.error || t("Couldn't read that feed.", "No se pudo leer ese feed.") })
      setState({ kind: "done", result: body as CheckResult })
    } catch {
      setState({ kind: "error", message: t("Couldn't reach Citizai. Try again.", "No se pudo conectar con Citizai. Inténtalo de nuevo.") })
    }
  }

  return (
    <div className="civic-feed-checker" data-testid="civic-feed-checker">
      <form onSubmit={e => { e.preventDefault(); void check() }}>
        <label htmlFor="civic-feed-url">{t("Check your civic feed", "Revisa tu feed cívico")}</label>
        <div className="civic-feed-row">
          <input
            id="civic-feed-url" type="text" inputMode="url" autoComplete="off" spellCheck={false}
            placeholder="https://" value={url} onChange={e => setUrl(e.target.value)}
            aria-describedby="civic-feed-status"
          />
          <button type="submit" className="partnership-button" data-variant="outline" disabled={state.kind === "busy" || url.trim().length < 8}>
            {state.kind === "busy" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {t("Check", "Revisar")}
          </button>
        </div>
      </form>
      <div id="civic-feed-status" role="status" aria-live="polite">
        {state.kind === "error" && <p className="civic-feed-error">{state.message}</p>}
        {state.kind === "done" && (
          <div className="civic-feed-result">
            <p>
              <strong>{state.result.title || t("Untitled feed", "Feed sin título")}</strong>
              {": "}
              {t(`${state.result.items.length} items read, ${state.result.calendarEvents} would go on the calendar.`,
                 `${state.result.items.length} elementos leídos, ${state.result.calendarEvents} irían al calendario.`)}
            </p>
            {state.result.problems.length === 0
              ? <p>{t("No problems found.", "No se encontraron problemas.")}</p>
              : (
                <>
                  <p>{t("Fix these:", "Corrige esto:")}</p>
                  <ul>{state.result.problems.map(problem => <li key={problem}>{problem}</li>)}</ul>
                </>
              )}
          </div>
        )}
      </div>
    </div>
  )
}

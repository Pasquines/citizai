import { useState } from "react"
import { AlertTriangle, X } from "lucide-react"

interface Alert {
  id: string
  message: string
  url?: string
  type: "deadline" | "election" | "meeting" | "vote"
}

// Hardcoded civic alerts relevant to common civic deadlines
const CIVIC_ALERTS: Alert[] = [
  {
    id: "voter-reg-reminder",
    message: "Voter registration deadlines vary by state — confirm yours before the next election.",
    url: "https://vote.gov",
    type: "election",
  },
  {
    id: "census-reminder",
    message: "Responding to census forms when requested is a civic duty that shapes funding for your community.",
    url: "https://www.census.gov",
    type: "deadline",
  },
  {
    id: "fafsa-reminder",
    message: "FAFSA opens October 1 each year. Filing early maximizes financial aid for students.",
    url: "https://studentaid.gov/h/apply-for-aid/fafsa",
    type: "deadline",
  },
]

const TYPE_COLORS: Record<string, string> = {
  deadline: "text-[#B31942] border-[#B31942]/30 bg-[#B31942]/5",
  election: "text-foreground border-foreground/30 bg-foreground/5",
  meeting: "text-purple-700 border-purple-300 bg-purple-50 dark:text-purple-300 dark:border-purple-700 dark:bg-purple-950",
  vote: "text-green-700 border-green-300 bg-green-50 dark:text-green-300 dark:border-green-700 dark:bg-green-950",
}

export default function CivicAlertBanner({ compact = false }: { compact?: boolean }) {
  const [dismissed, setDismissed] = useState<Set<string>>(() => {
    try {
      const s = localStorage.getItem("citizai-dismissed-alerts")
      return s ? new Set(JSON.parse(s)) : new Set()
    } catch { return new Set() }
  })

  const visible = CIVIC_ALERTS.filter(a => !dismissed.has(a.id))

  const dismiss = (id: string) => {
    setDismissed(prev => {
      const next = new Set(prev)
      next.add(id)
      try {
        localStorage.setItem("citizai-dismissed-alerts", JSON.stringify([...next]))
      } catch (error) {
        console.error("Couldn't save dismissed reminder:", error)
      }
      return next
    })
  }

  if (visible.length === 0) return null

  const alerts = (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {visible.map(alert => (
        <div key={alert.id} className={`flex items-start gap-3 rounded-md border p-4 ${TYPE_COLORS[alert.type]}`}>
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm">
            {alert.message}{" "}
            {alert.url && (
              <a
                href={alert.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium underline underline-offset-2"
              >
                Learn more
              </a>
            )}
          </p>
          <button
            type="button"
            onClick={() => dismiss(alert.id)}
            className="shrink-0 rounded-sm opacity-60 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Dismiss ${alert.id.replace(/-/g, " ")}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )

  if (compact) {
    return (
      <details className="mb-3 rounded-md border bg-card px-4 py-2.5" data-testid="civic-alerts">
        <summary className="cursor-pointer text-sm font-medium">
          Civic reminders <span className="text-muted-foreground">({visible.length})</span>
        </summary>
        <div className="pt-3">{alerts}</div>
      </details>
    )
  }

  return (
    <section aria-label="Civic reminders" className="mb-6 space-y-3" data-testid="civic-alerts">
      <h3 className="text-sm font-semibold">Civic reminders</h3>
      {alerts}
    </section>
  )
}

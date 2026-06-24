import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
  election: "text-[#0A3161] border-[#0A3161]/30 bg-[#0A3161]/5",
  meeting: "text-purple-700 border-purple-300 bg-purple-50 dark:text-purple-300 dark:border-purple-700 dark:bg-purple-950",
  vote: "text-green-700 border-green-300 bg-green-50 dark:text-green-300 dark:border-green-700 dark:bg-green-950",
}

export default function CivicAlertBanner() {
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
      localStorage.setItem("citizai-dismissed-alerts", JSON.stringify([...next]))
      return next
    })
  }

  if (visible.length === 0) return null

  // Show only the first non-dismissed alert
  const alert = visible[0]

  return (
    <div className={`flex items-start gap-3 rounded-md border px-3 py-2.5 ${TYPE_COLORS[alert.type]}`}>
      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
      <p className="flex-1 text-sm">
        {alert.message}{" "}
        {alert.url && (
          <a
            href={alert.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 font-medium"
          >
            Learn more
          </a>
        )}
      </p>
      <button
        onClick={() => dismiss(alert.id)}
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
        title="Dismiss"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

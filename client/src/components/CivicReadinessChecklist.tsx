import { useQuery } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, Circle, ClipboardList } from "lucide-react"

interface ChecklistItem {
  id: string
  label: string
  done: boolean
  detail?: string
}

interface CivicReadinessProps {
  positions: number
  reports: number
  following: number
  hasLocation: boolean
  hasInterests: boolean
  hasVoterStatus: boolean
  onAction?: (id: string) => void
}

export default function CivicReadinessChecklist({
  positions,
  reports,
  following,
  hasLocation,
  hasInterests,
  hasVoterStatus,
  onAction,
}: CivicReadinessProps) {
  const items: ChecklistItem[] = [
    {
      id: "location",
      label: "Set your location",
      done: hasLocation,
      detail: "Required for personalized civic info",
    },
    {
      id: "interests",
      label: "Choose your civic interests",
      done: hasInterests,
      detail: "Powers your personalized feed",
    },
    {
      id: "voter",
      label: "Check voter registration status",
      done: hasVoterStatus,
      detail: "Know you're ready to vote",
    },
    {
      id: "position",
      label: "Take your first civic position",
      done: positions > 0,
      detail: "Record your stance on issues",
    },
    {
      id: "follow",
      label: "Follow a civic issue",
      done: following > 0,
      detail: "Stay updated on what matters to you",
    },
    {
      id: "report",
      label: "Report a local issue",
      done: reports > 0,
      detail: "Help improve your community",
    },
  ]

  const doneCount = items.filter(i => i.done).length
  const pct = Math.round((doneCount / items.length) * 100)

  if (doneCount === items.length) return null

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-[#0A3161]" />
            Civic readiness checklist
          </div>
          <Badge variant="outline">{doneCount} / {items.length}</Badge>
        </CardTitle>
        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden mt-1">
          <div
            className="h-full rounded-full bg-[#0A3161] transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {items.filter(i => !i.done).slice(0, 4).map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-3 cursor-pointer group"
              onClick={() => onAction?.(item.id)}
            >
              <Circle className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
              <div>
                <span className="text-sm font-medium group-hover:text-primary transition-colors">{item.label}</span>
                {item.detail && (
                  <p className="text-xs text-muted-foreground">{item.detail}</p>
                )}
              </div>
            </li>
          ))}
          {items.filter(i => i.done).slice(0, 2).map((item) => (
            <li key={item.id} className="flex items-start gap-3 opacity-50">
              <CheckCircle className="h-4 w-4 mt-0.5 shrink-0 text-green-600" />
              <span className="text-sm line-through">{item.label}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, MapPin, FileText, AlertTriangle, Bookmark, Star } from "lucide-react"
import { useInterfaceCopy, useInterfaceLanguage } from "@/lib/interface-language"

interface TimelineEvent {
  id: string
  date: Date
  type: "position" | "report" | "saved" | "followed" | "joined"
  label: string
  detail?: string
  badge?: string
}

interface CivicTimelineProps {
  positions: Array<{ id: string; issue: string; stance: string; createdAt?: string | null }>
  reports: Array<{ id: string; issueType: string; status: string; createdAt?: string | null }>
  joinedAt?: string
}

const typeConfig = {
  position: { icon: FileText, color: "text-blue-500", label: "Position taken" },
  report: { icon: AlertTriangle, color: "text-amber-500", label: "Issue reported" },
  saved: { icon: Bookmark, color: "text-green-500", label: "Article saved" },
  followed: { icon: Star, color: "text-purple-500", label: "Issue followed" },
  joined: { icon: Star, color: "text-[#B31942]", label: "Joined Citizai" },
}

export default function CivicTimeline({ positions, reports, joinedAt }: CivicTimelineProps) {
  const ui = useInterfaceCopy()
  const language = useInterfaceLanguage()
  const details: Record<string, string> = {
    "strongly support": "Apoyo firmemente", support: "Apoyo", neutral: "Neutral", oppose: "Me opongo",
    "strongly oppose": "Me opongo firmemente", submitted: "Enviado", "in-progress": "En curso", resolved: "Resuelto",
  }
  const events = useMemo<TimelineEvent[]>(() => {
    const list: TimelineEvent[] = []

    positions?.forEach(p => {
      if (p.createdAt) {
        list.push({
          id: `pos-${p.id}`,
          date: new Date(p.createdAt),
          type: "position",
          label: p.issue,
          detail: p.stance.replace(/-/g, " "),
          badge: p.stance,
        })
      }
    })

    reports?.forEach(r => {
      if (r.createdAt) {
        list.push({
          id: `rep-${r.id}`,
          date: new Date(r.createdAt),
          type: "report",
          label: r.issueType,
          detail: r.status,
        })
      }
    })

    if (joinedAt) {
      list.push({
        id: "joined",
        date: new Date(joinedAt),
        type: "joined",
        label: "Started your civic journey",
      })
    }

    return list.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 10)
  }, [positions, reports, joinedAt])

  if (events.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-5 w-5 text-foreground" />
            {ui("Civic activity timeline", "Historial de actividad cívica")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            {ui("Your civic activity will appear here as you take positions and report issues.", "Tu actividad cívica aparecerá aquí a medida que registres posturas y reportes problemas.")}
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Clock className="h-5 w-5 text-foreground" />
          {ui("Civic activity timeline", "Historial de actividad cívica")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
          <div className="space-y-4">
            {events.map((event) => {
              const cfg = typeConfig[event.type]
              const Icon = cfg.icon
              return (
                <div key={event.id} className="flex items-start gap-4 relative">
                  <div className={`shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center z-10 ${cfg.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0 pt-1">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <p className="text-sm font-medium leading-snug">{event.type === "joined" ? ui(event.label, "Comenzaste tu participación cívica") : event.label}</p>
                        {event.detail && (
                          <p className="text-xs text-muted-foreground mt-0.5 capitalize">{ui(event.detail, details[event.detail] ?? event.detail)}</p>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground shrink-0">
                        {event.date.toLocaleDateString(language === "es" ? "es-US" : "en-US", { month: "short", day: "numeric" })}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

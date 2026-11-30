import { useLocation } from "wouter"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Zap, CalendarDays, FileText, Users, BookOpen, HelpCircle, Map, Star } from "lucide-react"

interface QuickAction {
  label: string
  icon: React.ElementType
  path: string
  desc: string
}

const QUICK_ACTIONS: QuickAction[] = [
  { label: "Civic calendar", icon: CalendarDays, path: "/civic-calendar", desc: "View & add civic events" },
  { label: "My actions", icon: Star, path: "/my-actions", desc: "Goals, positions, reports" },
  { label: "Saved articles", icon: BookOpen, path: "/saved-articles", desc: "Reading list & notes" },
  { label: "Civic resources", icon: Map, path: "/civic-resources", desc: "Government tools & links" },
  { label: "Help center", icon: HelpCircle, path: "/help-center", desc: "Guides & FAQ" },
  { label: "Report an issue", icon: FileText, path: "/my-actions", desc: "Document a civic problem" },
]

export default function CivicQuickActions() {
  const [, navigate] = useLocation()

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Zap className="h-5 w-5 text-amber-500" />
          Quick navigation
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {QUICK_ACTIONS.map(a => (
            <button
              key={a.path + a.label}
              onClick={() => navigate(a.path)}
              className="flex flex-col items-start gap-1 p-3 rounded-md border hover-elevate text-left"
            >
              <a.icon className="h-4 w-4 text-foreground dark:text-blue-400" />
              <span className="text-sm font-medium leading-snug">{a.label}</span>
              <span className="text-xs text-muted-foreground leading-snug">{a.desc}</span>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

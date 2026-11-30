import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Users2, Sparkles, ExternalLink, CalendarDays, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface BoardCommission {
  name: string
  type: "planning" | "zoning" | "health" | "education" | "environment" | "police" | "arts" | "civil-service" | "ethics" | "transit"
  description: string
  meetingSchedule: string
  openSeats: number
  applicationDeadline?: string
  requirements: string[]
  responsibilities: string[]
  applicationUrl?: string
  meetingsUrl?: string
  stipend?: string
}

interface CivicBoardsCommissionsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  planning: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  zoning: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  health: "border-[#B31942] text-[#B31942]",
  education: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  environment: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  police: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  arts: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "civil-service": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  ethics: "border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  transit: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicBoardsCommissions({ location, language = "en" }: CivicBoardsCommissionsProps) {
  const [boards, setBoards] = useState<BoardCommission[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/boards-commissions", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setBoards(data.boards || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load boards & commissions", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users2 className="h-5 w-5 text-purple-500" />
            Boards &amp; commissions
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (boards) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!boards && !mutation.isPending ? "Find opportunities" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && boards && (
        <CardContent>
          {boards.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your city's website to find citizen advisory boards and volunteer commissions.</p>
          ) : (
            <div className="space-y-3">
              {boards.map((b, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{b.name}</p>
                      {b.openSeats > 0 && (
                        <p className="text-xs text-green-600 dark:text-green-400 font-medium">{b.openSeats} open seat{b.openSeats > 1 ? "s" : ""}</p>
                      )}
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[b.type]}`}>{b.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{b.description}</p>
                  <p className="text-xs flex items-center gap-1"><CalendarDays className="h-3 w-3 text-muted-foreground" />Meets: {b.meetingSchedule}</p>
                  {b.stipend && <p className="text-xs text-green-600 dark:text-green-400 font-medium">Stipend: {b.stipend}</p>}
                  {b.requirements.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-0.5">Requirements:</p>
                      <div className="flex flex-wrap gap-1">
                        {b.requirements.map((req, ri) => (
                          <span key={ri} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <CheckCircle2 className="h-2.5 w-2.5 text-green-500" />{req}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {b.applicationDeadline && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">Application deadline: {b.applicationDeadline}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {b.applicationUrl && <a href={b.applicationUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply now</a>}
                    {b.meetingsUrl && <a href={b.meetingsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Meeting agendas</a>}
                  </div>
                  {i < boards.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify openings with your city clerk or mayor's office.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

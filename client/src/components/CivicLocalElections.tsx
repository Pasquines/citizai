import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Vote, Sparkles, ExternalLink, CalendarDays, MapPin, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LocalElection {
  name: string
  date: string
  type: "primary" | "general" | "runoff" | "special" | "municipal" | "school-board" | "ballot-measure"
  offices: string[]
  registrationDeadline: string
  earlyVotingDates?: string
  mailBallotDeadline?: string
  pollsOpen: string
  pollsClose: string
  sampleBallotUrl?: string
  electionBoardUrl?: string
  pollFinderUrl?: string
}

interface CivicLocalElectionsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  primary: "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
  general: "border-[#B31942] text-[#B31942]",
  runoff: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  special: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  municipal: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "school-board": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "ballot-measure": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicLocalElections({ location, language = "en" }: CivicLocalElectionsProps) {
  const [elections, setElections] = useState<LocalElection[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/local-elections", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setElections(data.elections || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load election info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Vote className="h-5 w-5 text-[#B31942]" />
            Upcoming local elections
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (elections) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!elections && !mutation.isPending ? "View elections" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && elections && (
        <CardContent>
          {elections.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming elections found. Check your local election board's website for the latest schedule.</p>
          ) : (
            <div className="space-y-4">
              {elections.map((e, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-semibold flex-1">{e.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[e.type]}`}>{e.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-sm font-medium text-[#B31942] flex items-center gap-1"><CalendarDays className="h-4 w-4" />{e.date}</p>

                  {e.offices.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {e.offices.map((o, oi) => (
                        <span key={oi} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{o}</span>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-0.5 text-xs text-muted-foreground">
                    {e.registrationDeadline && <span>Registration deadline: <span className="font-medium text-foreground">{e.registrationDeadline}</span></span>}
                    {e.earlyVotingDates && <span>Early voting: <span className="font-medium text-foreground">{e.earlyVotingDates}</span></span>}
                    {e.mailBallotDeadline && <span>Mail ballot deadline: <span className="font-medium text-foreground">{e.mailBallotDeadline}</span></span>}
                    {e.pollsOpen && e.pollsClose && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />Polls: {e.pollsOpen} – {e.pollsClose}</span>}
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs">
                    {e.pollFinderUrl && <a href={e.pollFinderUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#0A3161] dark:text-blue-400 hover:underline"><MapPin className="h-3 w-3" />Find my poll</a>}
                    {e.sampleBallotUrl && <a href={e.sampleBallotUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#0A3161] dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Sample ballot</a>}
                    {e.electionBoardUrl && <a href={e.electionBoardUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#0A3161] dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Election board</a>}
                  </div>
                  {i < elections.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">From official election calendars. Each date links to its source.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

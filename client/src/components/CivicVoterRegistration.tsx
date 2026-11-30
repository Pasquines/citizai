import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Vote, Sparkles, ExternalLink, CalendarDays, CheckCircle2, AlertTriangle, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VoterRegData {
  state: string
  registrationDeadline: string
  onlineRegistrationUrl: string
  checkRegistrationUrl: string
  pollingPlaceUrl: string
  absenteeUrl?: string
  earlyVotingInfo?: string
  automaticRegistration: boolean
  sameDay: boolean
  preregistration: boolean
  preregistrationAge?: number
  idRequired: boolean
  idTypes?: string[]
  steps: Array<{ step: number; action: string; detail: string }>
  upcomingElections: Array<{ name: string; date: string; type: string }>
}

interface CivicVoterRegistrationProps {
  location: string
  language?: string
}

export default function CivicVoterRegistration({ location, language = "en" }: CivicVoterRegistrationProps) {
  const [data, setData] = useState<VoterRegData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/voter-registration-guide", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load voter registration info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Vote className="h-5 w-5 text-[#B31942]" />
            Voter registration guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View guide" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: "Online reg.", yes: !!data.onlineRegistrationUrl },
              { label: "Same-day reg.", yes: data.sameDay },
              { label: "Auto registration", yes: data.automaticRegistration },
              { label: "Pre-registration", yes: data.preregistration },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs">
                {item.yes
                  ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  : <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                <span className={item.yes ? "" : "text-muted-foreground"}>{item.label}</span>
              </div>
            ))}
          </div>

          {data.registrationDeadline && (
            <div className="flex items-center gap-2 text-xs bg-muted rounded-md p-2">
              <CalendarDays className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span><span className="font-medium">Registration deadline:</span> <span className="text-amber-600 dark:text-amber-400 font-semibold">{data.registrationDeadline}</span></span>
            </div>
          )}

          {data.idRequired && data.idTypes && (
            <div>
              <p className="text-xs font-semibold mb-0.5">ID required to vote</p>
              <div className="flex flex-wrap gap-1">
                {data.idTypes.map((id, i) => (
                  <span key={i} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{id}</span>
                ))}
              </div>
            </div>
          )}

          {data.steps.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to register</p>
              <div className="space-y-1.5">
                {data.steps.map((s) => (
                  <div key={s.step} className="flex gap-2 text-xs">
                    <span className="shrink-0 w-4 h-4 rounded-full bg-secondary text-white flex items-center justify-center text-[10px] font-bold">{s.step}</span>
                    <div>
                      <span className="font-medium">{s.action}: </span>
                      <span className="text-muted-foreground">{s.detail}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.upcomingElections.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[#B31942]" />Upcoming elections</p>
              {data.upcomingElections.map((el, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="font-medium">{el.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{el.type}</Badge>
                    <span className="text-muted-foreground">{el.date}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 text-xs pt-1 border-t">
            <a href={data.onlineRegistrationUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Register online</a>
            <a href={data.checkRegistrationUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Check registration</a>
            <a href={data.pollingPlaceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Find polling place</a>
            {data.absenteeUrl && <a href={data.absenteeUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Mail ballot</a>}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Verify deadlines and rules at your state's official elections website.</p>
        </CardContent>
      )}
    </Card>
  )
}

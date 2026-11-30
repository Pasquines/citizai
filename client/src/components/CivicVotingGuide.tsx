import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { votingGuideResponseSchema } from "@/lib/aiResponse"
import { Loader2, Vote, Sparkles, ExternalLink, CalendarDays, MapPin, CheckCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VotingGuideData {
  registrationUrl: string
  registrationDeadlineNote: string
  checkRegistrationUrl: string
  votingMethods: Array<{ method: string; available: boolean; howTo: string }>
  idRequirements: string
  pollingPlaceFinder: string
  earlyVotingNote: string
  absenteeNote: string
  sampleBallotUrl?: string
  language211: boolean
  accessibilityNote: string
}

interface CivicVotingGuideProps {
  location: string
  language?: string
}

export default function CivicVotingGuide({ location, language = "en" }: CivicVotingGuideProps) {
  const [guide, setGuide] = useState<VotingGuideData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/voting-guide", { location, language })
      const parsed = votingGuideResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete voting guide response")
      return parsed.data
    },
    onMutate: () => { setGuide(null); setExpanded(false) },
    onSuccess: (data) => { setGuide(data); setExpanded(true) },
    onError: () => toast({ title: "Could not load voting guide", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Vote className="h-5 w-5 text-[#B31942]" />
            Complete voting guide
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (guide) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!guide && !mutation.isPending ? "How to vote" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && guide && (
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <a href={guide.registrationUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 p-2 rounded-md bg-[#B31942]/5 border border-[#B31942]/20 text-xs text-[#B31942] font-medium hover:bg-[#B31942]/10 transition-colors">
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />Register to vote
            </a>
            <a href={guide.checkRegistrationUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 p-2 rounded-md bg-foreground/5 border border-foreground/20 text-xs text-foreground dark:text-blue-400 font-medium hover:bg-foreground/10 transition-colors">
              <CheckCircle className="h-3.5 w-3.5 shrink-0" />Check registration
            </a>
          </div>

          <div>
            <p className="text-xs font-semibold mb-1.5">Voting methods available</p>
            <div className="space-y-1">
              {guide.votingMethods.map((v, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <CheckCircle className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${v.available ? "text-green-500" : "text-muted-foreground"}`} />
                  <div>
                    <span className={`font-medium ${v.available ? "" : "text-muted-foreground line-through"}`}>{v.method}</span>
                    {v.available && <p className="text-muted-foreground">{v.howTo}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs"><span className="font-medium">ID required:</span> <span className="text-muted-foreground">{guide.idRequirements}</span></p>
            <p className="text-xs"><span className="font-medium flex items-center gap-1 inline-flex"><CalendarDays className="h-3 w-3" />Registration deadline:</span> <span className="text-muted-foreground">{guide.registrationDeadlineNote}</span></p>
            <p className="text-xs"><span className="font-medium">Early voting:</span> <span className="text-muted-foreground">{guide.earlyVotingNote}</span></p>
            <p className="text-xs"><span className="font-medium">Mail-in/Absentee:</span> <span className="text-muted-foreground">{guide.absenteeNote}</span></p>
            <p className="text-xs"><span className="font-medium">Accessibility:</span> <span className="text-muted-foreground">{guide.accessibilityNote}</span></p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a href={guide.pollingPlaceFinder} target="_blank" rel="noopener noreferrer"
              className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
              <MapPin className="h-3 w-3" />Find my polling place
            </a>
            {guide.sampleBallotUrl && (
              <a href={guide.sampleBallotUrl} target="_blank" rel="noopener noreferrer"
                className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <ExternalLink className="h-3 w-3" />Sample ballot
              </a>
            )}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Verify deadlines at vote.gov or your state's Secretary of State website.</p>
        </CardContent>
      )}
    </Card>
  )
}

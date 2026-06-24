import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Vote, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VoterGuideItem {
  race: string
  candidates: string
  keyIssues: string
  electionDate: string
  votingMethod: string
}

interface CivicVoterGuideProps {
  location: string
  language?: string
}

export default function CivicVoterGuide({ location, language = "en" }: CivicVoterGuideProps) {
  const [items, setItems] = useState<VoterGuideItem[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/voter-guide", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setItems(data.races || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load voter guide", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Vote className="h-5 w-5 text-[#B31942]" />
            Voter guide — upcoming races
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (items) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!items && !mutation.isPending ? "View guide" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && items && (
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming election races found for this location.</p>
          ) : (
            <div className="space-y-4">
              {items.map((item, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="font-medium text-sm flex-1">{item.race}</p>
                    <Badge variant="outline" className="text-xs shrink-0">{item.electionDate}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Candidates: </span>{item.candidates}</p>
                  <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Key issues: </span>{item.keyIssues}</p>
                  <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">How to vote: </span>{item.votingMethod}</p>
                  {i < items.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated guide. Verify candidates and dates with your state election office.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

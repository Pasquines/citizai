import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Brain, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, MessageSquare } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface MentalHealthResource {
  name: string
  type: "crisis" | "community-center" | "sliding-scale" | "peer-support" | "substance-use" | "youth-mental-health" | "telehealth" | "support-group" | "workplace"
  description: string
  eligibility?: string
  cost: string
  available24_7: boolean
  phone?: string
  textLine?: string
  chatUrl?: string
  url?: string
  languages?: string[]
}

interface CivicMentalHealthProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  crisis: "border-[#B31942] text-[#B31942]",
  "community-center": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "sliding-scale": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "peer-support": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "substance-use": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "youth-mental-health": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  telehealth: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "support-group": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  workplace: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicMentalHealth({ location, language = "en" }: CivicMentalHealthProps) {
  const [resources, setResources] = useState<MentalHealthResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/mental-health", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load mental health resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-500" />
            Mental health resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find support" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent className="space-y-3">
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 text-xs">
            <p className="font-semibold text-[#B31942] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />Mental health crisis — free 24/7</p>
            <div className="flex flex-wrap gap-3 mt-0.5">
              <a href="tel:988" className="font-bold text-[#B31942] hover:underline flex items-center gap-1"><PhoneCall className="h-3 w-3" />Call or text 988</a>
              <a href="sms:741741&body=HELLO" className="text-muted-foreground hover:underline flex items-center gap-1"><MessageSquare className="h-3 w-3" />Text HELLO to 741741</a>
            </div>
          </div>

          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 988 or visit samhsa.gov/find-help for 24/7 mental health and substance use crisis support.</p>
          ) : (
            <div className="space-y-2">
              {resources.map((r, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-xs font-medium">{r.name}</p>
                      {r.available24_7 && <span className="text-xs text-[#B31942] font-medium">24/7</span>}
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.eligibility && <p className="text-xs text-muted-foreground"><span className="font-medium">Who:</span> {r.eligibility}</p>}
                  <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                  {r.languages && r.languages.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.languages.map((lang, li) => <span key={li} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{lang}</span>)}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.textLine && <span className="flex items-center gap-1 text-muted-foreground"><MessageSquare className="h-3 w-3" />Text: {r.textLine}</span>}
                    {r.chatUrl && <a href={r.chatUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Chat</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Call 988 anytime for immediate free mental health crisis support.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

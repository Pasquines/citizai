import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Volume2, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DeafRightsInfo {
  topic: string
  type: "ada-interpreter" | "hospital-rights" | "court-interpreter" | "telecommunications" | "closed-captioning" | "education-rights" | "workplace-rights" | "relay-services" | "housing-rights" | "state-deaf-services"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicDeafRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "ada-interpreter": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "hospital-rights": "border-[#B31942] text-[#B31942]",
  "court-interpreter": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "telecommunications": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "closed-captioning": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "education-rights": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "workplace-rights": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "relay-services": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "housing-rights": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "state-deaf-services": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicDeafRights({ location, language = "en" }: CivicDeafRightsProps) {
  const [data, setData] = useState<{ info: DeafRightsInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/deaf-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load Deaf rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-foreground" />
            Deaf &amp; hard of hearing rights — ASL interpreters, captions &amp; ADA access
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Deaf &amp; hard of hearing rights in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.action}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. ADA Title II &amp; III: state/local government and businesses must provide effective communication for Deaf/HoH individuals — this includes qualified ASL interpreters, written notes, or other auxiliary aids. Hospitals: Section 504 of Rehabilitation Act requires federally funded hospitals to provide free, qualified interpreters — NOT a family member. Courts: ADA and Court Interpreters Act ensure Deaf defendants and witnesses get qualified interpreters. Telecommunications Relay Service (TRS): FCC mandates free relay services in all 50 states; Video Relay Service (VRS) allows ASL calls via video. Closed captioning: FCC requires captions on all TV programs and many online videos. IDEA: Deaf children are entitled to appropriate education including ASL instruction and interpreter services. NAD: nad.org.</p>
        </CardContent>
      )}
    </Card>
  )
}

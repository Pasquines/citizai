import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Megaphone, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PetitionInfo {
  topic: string
  type: "free-assembly" | "protest-permits" | "counter-protest" | "online-petition" | "government-petition" | "sidewalk-canvassing" | "free-speech-zones" | "police-interaction" | "civil-disobedience" | "redress-of-grievances"
  description: string
  stateRule?: string
  yourRight: string
  url?: string
  phone?: string
}

interface CivicPetitionRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "free-assembly": "border-[#B31942] text-[#B31942]",
  "protest-permits": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "counter-protest": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "online-petition": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "government-petition": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "sidewalk-canvassing": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "free-speech-zones": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "police-interaction": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "civil-disobedience": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "redress-of-grievances": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicPetitionRights({ location, language = "en" }: CivicPetitionRightsProps) {
  const [data, setData] = useState<{ info: PetitionInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/petition-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load petition rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-[#B31942]" />
            Petition &amp; assembly rights — protest, canvass &amp; petition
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
              <p className="text-xs font-semibold mb-1">First Amendment assembly &amp; petition rights in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Your right:</span> {item.yourRight}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. 1st Amendment protects assembly and petition on public property (streets, sidewalks, parks) — government may impose reasonable time/place/manner restrictions. "Free speech zones" far from the event are constitutionally suspect. ACLU.org: know your rights at a protest. If arrested at a protest, note badge numbers, invoke right to remain silent, call a lawyer. National Lawyers Guild legal observer hotline: nlg.org.</p>
        </CardContent>
      )}
    </Card>
  )
}

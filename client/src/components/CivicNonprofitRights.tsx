import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Heart, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface NonprofitInfo {
  topic: string
  type: "501c3-basics" | "starting-nonprofit" | "board-duties" | "financial-transparency" | "political-activity" | "state-registration" | "donor-rights" | "charity-fraud" | "dissolution" | "fiscal-sponsorship"
  description: string
  stateRule?: string
  howTo: string
  url?: string
  phone?: string
}

interface CivicNonprofitRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "501c3-basics": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "starting-nonprofit": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "board-duties": "border-[#B31942] text-[#B31942]",
  "financial-transparency": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "political-activity": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "state-registration": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "donor-rights": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "charity-fraud": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "dissolution": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "fiscal-sponsorship": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicNonprofitRights({ location, language = "en" }: CivicNonprofitRightsProps) {
  const [data, setData] = useState<{ info: NonprofitInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/nonprofit-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load nonprofit info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#B31942]" />
            Nonprofits &amp; charities — start, run &amp; protect your organization
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore nonprofit rules" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Nonprofit law in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.howTo}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. 501(c)(3) organizations must file Form 990 annually (public record — search on ProPublica Nonprofit Explorer or GuideStar). 501(c)(3)s cannot endorse political candidates but can engage in issue advocacy and voter education. Donor rights: donors may request a charity's 990 and audited financials. Report charity fraud to your state attorney general's charity registration office and the IRS.</p>
        </CardContent>
      )}
    </Card>
  )
}

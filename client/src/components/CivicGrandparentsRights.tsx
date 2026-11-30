import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Heart, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface GrandparentsRightsInfo {
  topic: string
  type: "visitation-statute" | "custody-standard" | "troxel-limitation" | "standing-to-petition" | "when-parents-disagree" | "grandparent-adoption" | "dependency-cases" | "military-family" | "step-grandparents" | "mediation"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicGrandparentsRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "visitation-statute": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "custody-standard": "border-[#B31942] text-[#B31942]",
  "troxel-limitation": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "standing-to-petition": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "when-parents-disagree": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "grandparent-adoption": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "dependency-cases": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "military-family": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "step-grandparents": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "mediation": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicGrandparentsRights({ location, language = "en" }: CivicGrandparentsRightsProps) {
  const [data, setData] = useState<{ info: GrandparentsRightsInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/grandparents-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load grandparents' rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#B31942]" />
            Grandparents' rights — visitation, custody &amp; your legal standing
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
              <p className="text-xs font-semibold mb-1">Grandparents' rights in {location}</p>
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
          <p className="text-xs text-muted-foreground">AI-generated. Troxel v. Granville (2000): the Supreme Court established that fit parents have a constitutional right to direct their children's lives — grandparent visitation must overcome this presumption. All 50 states have grandparent visitation statutes, but requirements vary enormously. Grandparents have the strongest claims when: a parent is deceased, the parents are divorced, or when grandparents have been the child's primary caregiver. Mediation before litigation greatly improves outcomes and preserves family relationships.</p>
        </CardContent>
      )}
    </Card>
  )
}

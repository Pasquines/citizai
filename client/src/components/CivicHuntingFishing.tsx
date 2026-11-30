import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Fish, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HuntingFishingRule {
  topic: string
  type: "license-requirements" | "season-dates" | "bag-limits" | "public-lands" | "private-land-access" | "poaching-reporting" | "tribal-rights" | "waterway-access" | "tag-system" | "youth-programs"
  description: string
  stateRule?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicHuntingFishingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "license-requirements": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "season-dates": "border-[#B31942] text-[#B31942]",
  "bag-limits": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "public-lands": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "private-land-access": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "poaching-reporting": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "tribal-rights": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "waterway-access": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "tag-system": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "youth-programs": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicHuntingFishing({ location, language = "en" }: CivicHuntingFishingProps) {
  const [data, setData] = useState<{ rules: HuntingFishingRule[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/hunting-fishing", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load hunting/fishing info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Fish className="h-5 w-5 text-teal-600" />
            Hunting &amp; fishing rights — licenses, seasons &amp; access
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check regulations" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rules.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Hunting &amp; fishing regulations in {location}</p>
              <div className="space-y-1.5">
                {data.rules.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{r.howToAccess}</span></p>
                    <p className="text-xs text-muted-foreground font-medium">{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get license</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Always carry your license and relevant stamps. Report poaching to your state fish &amp; wildlife agency's tip line — many pay rewards. Public land hunting maps: onX Hunt app, HuntStand. Tribal treaty rights may supersede state limits in certain areas. Hunter Education required for first-time license holders in most states.</p>
        </CardContent>
      )}
    </Card>
  )
}

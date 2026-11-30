import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Wind, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SmokingInfo {
  topic: string
  type: "workplace-ban" | "restaurant-bar-ban" | "outdoor-restrictions" | "apartment-smoking" | "vaping-ecig" | "cannabis-smoking" | "secondhand-smoke-rights" | "hotel-rights" | "tenant-protections" | "cessation-resources"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicSmokingOrdinancesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "workplace-ban": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "restaurant-bar-ban": "border-[#B31942] text-[#B31942]",
  "outdoor-restrictions": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "apartment-smoking": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "vaping-ecig": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "cannabis-smoking": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "secondhand-smoke-rights": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "hotel-rights": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "tenant-protections": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "cessation-resources": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicSmokingOrdinances({ location, language = "en" }: CivicSmokingOrdinancesProps) {
  const [data, setData] = useState<{ info: SmokingInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/smoking-ordinances", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load smoking ordinance info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Wind className="h-5 w-5 text-foreground" />
            Smoking &amp; vaping rules — your rights around secondhand smoke
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check local rules" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Smoking &amp; vaping rules in {location}</p>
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
          <p className="text-xs text-muted-foreground">AI-generated. Most states prohibit smoking in enclosed workplaces and restaurants — but rules for outdoor areas, apartments, and e-cigarettes vary widely. Secondhand smoke: if neighbor's smoke enters your unit, it may violate the implied warranty of habitability or your lease's "quiet enjoyment" clause. Free cessation help: 1-800-QUIT-NOW (national quitline, free patches/gum in many states). Vaping/e-cigarettes: FDA-regulated; many states treat vaping same as cigarettes in public places.</p>
        </CardContent>
      )}
    </Card>
  )
}

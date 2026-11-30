import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Recycle, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ZeroWasteInfo {
  topic: string
  type: "recycling-mandates" | "composting-rules" | "plastic-bans" | "e-waste" | "hazardous-disposal" | "right-to-repair" | "food-waste" | "extended-producer-responsibility" | "zero-waste-programs" | "illegal-dumping"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicZeroWasteProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "recycling-mandates": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "composting-rules": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "plastic-bans": "border-[#B31942] text-[#B31942]",
  "e-waste": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "hazardous-disposal": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "right-to-repair": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "food-waste": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "extended-producer-responsibility": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "zero-waste-programs": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "illegal-dumping": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicZeroWaste({ location, language = "en" }: CivicZeroWasteProps) {
  const [data, setData] = useState<{ info: ZeroWasteInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/zero-waste", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load zero waste info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Recycle className="h-5 w-5 text-green-600" />
            Zero waste &amp; recycling — local rules, plastic bans &amp; e-waste
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find local rules" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Zero waste rules in {location}</p>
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
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Find drop-off</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. 10 states have banned single-use plastic bags; many cities go further. Composting mandates: CA SB 1383 requires all residents to separate organics from trash — largest such mandate in the US. E-waste: 25 states have manufacturer take-back programs — Best Buy, Staples accept electronics for free. Right to repair: 20+ states have enacted right-to-repair laws for electronics, farm equipment, and medical devices. Extended Producer Responsibility (EPR): OR, ME, CO, CA have EPR laws shifting packaging waste costs to manufacturers. Earth911.com: find recycling drop-offs for any material nationwide.</p>
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Wifi, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Monitor } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DigitalProgram {
  name: string
  type: "low-cost-internet" | "free-device" | "acp" | "digital-literacy" | "library-wifi" | "senior-tech" | "school-device" | "hotspot" | "broadband-map"
  description: string
  eligibility: string
  benefit: string
  cost: string
  howToApply: string
  phone?: string
  url?: string
}

interface CivicDigitalAccessProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "low-cost-internet": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "free-device": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  acp: "border-[#B31942] text-[#B31942]",
  "digital-literacy": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "library-wifi": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "senior-tech": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "school-device": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  hotspot: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "broadband-map": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicDigitalAccess({ location, language = "en" }: CivicDigitalAccessProps) {
  const [data, setData] = useState<{ programs: DigitalProgram[], speedTest?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/digital-access", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load digital access info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Wifi className="h-5 w-5 text-foreground" />
            Free &amp; low-cost internet access
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find options" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.speedTest && (
            <a href={data.speedTest} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground dark:text-blue-400 hover:underline">
              <Monitor className="h-3.5 w-3.5" />Test your internet speed at FCC's broadband map
            </a>
          )}

          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Digital access programs in {location}</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Who qualifies:</span> {p.eligibility}</p>
                    <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Benefit: {p.benefit}</p>
                    <p className={`text-xs font-medium ${p.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{p.cost}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Apply:</span> {p.howToApply}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                      {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply now</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. The FCC Affordable Connectivity Program has ended but some ISP programs continue. Check broadbandnow.com for low-income internet options in {location}.</p>
        </CardContent>
      )}
    </Card>
  )
}

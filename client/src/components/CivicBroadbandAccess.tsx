import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Wifi, Sparkles, ExternalLink, PhoneCall, DollarSign, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface BroadbandProgram {
  name: string
  type: "federal-subsidy" | "state-program" | "isp-discount" | "device-program" | "public-wifi" | "digital-skills" | "low-income-plan"
  description: string
  eligibility: string
  benefit: string
  monthlyCost?: string
  applicationProcess: string
  phone?: string
  url?: string
  applyUrl?: string
}

interface CivicBroadbandAccessProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "federal-subsidy": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "state-program": "border-[#B31942] text-[#B31942]",
  "isp-discount": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "device-program": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "public-wifi": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "digital-skills": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "low-income-plan": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicBroadbandAccess({ location, language = "en" }: CivicBroadbandAccessProps) {
  const [programs, setPrograms] = useState<BroadbandProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/broadband-access", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load broadband programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Wifi className="h-5 w-5 text-sky-500" />
            Affordable internet &amp; broadband access
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (programs) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Find programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit affordableconnectivity.gov or call 877-384-2575 to find low-cost internet programs near you.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5">
                    <DollarSign className="h-3 w-3" />{p.benefit}
                  </p>
                  {p.monthlyCost && <p className="text-xs text-muted-foreground">After discount: {p.monthlyCost}/mo</p>}
                  <p className="text-xs flex items-start gap-1">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                    <span className="text-muted-foreground"><span className="font-medium">How to apply:</span> {p.applicationProcess}</span>
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.applyUrl && <a href={p.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply</a>}
                    {p.url && !p.applyUrl && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Visit getinternet.gov for the FCC's official low-cost internet program directory.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

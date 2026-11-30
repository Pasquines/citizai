import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Building2, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface AffordableHousingProgram {
  name: string
  type: "section-8" | "public-housing" | "low-income-tax-credit" | "rent-subsidy" | "affordable-unit" | "waiting-list" | "first-time-homebuyer" | "down-payment"
  description: string
  eligibility: string
  waitlistStatus: "open" | "closed" | "lottery" | "unknown"
  avgWait?: string
  rentRange?: string
  phone?: string
  url?: string
  applyUrl?: string
}

interface CivicHousingSearchProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "section-8": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "public-housing": "border-[#B31942] text-[#B31942]",
  "low-income-tax-credit": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "rent-subsidy": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "affordable-unit": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "waiting-list": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "first-time-homebuyer": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "down-payment": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

const WAITLIST_COLORS: Record<string, string> = {
  open: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  closed: "border-[#B31942] text-[#B31942]",
  lottery: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  unknown: "border-muted-foreground text-muted-foreground",
}

export default function CivicHousingSearch({ location, language = "en" }: CivicHousingSearchProps) {
  const [programs, setPrograms] = useState<AffordableHousingProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/housing-search", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load affordable housing info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-foreground" />
            Affordable housing programs
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (programs) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Find housing" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your local housing authority or visit HUD.gov to find affordable housing programs near you.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <div className="flex gap-1">
                      <Badge variant="outline" className={`text-xs shrink-0 ${WAITLIST_COLORS[p.waitlistStatus]}`}>{p.waitlistStatus}</Badge>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.rentRange && <span className="text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{p.rentRange}</span>}
                    {p.avgWait && <span className="text-amber-600 dark:text-amber-400">Avg wait: {p.avgWait}</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.applyUrl && <a href={p.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply now</a>}
                    {p.url && !p.applyUrl && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your local Public Housing Authority or HUD at 1-800-569-4287 for official affordable housing assistance.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, KeyRound, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VoucherProgram {
  name: string
  type: "section-8" | "project-based" | "rapid-rehousing" | "emergency-housing" | "veterans-voucher" | "disability-voucher" | "shelter-plus-care" | "state-rental-assistance"
  description: string
  eligibility: string
  waitlistStatus: "open" | "closed" | "lottery"
  waitlistLength?: string
  paymentStandard?: string
  howToApply: string
  phone?: string
  url?: string
}

interface VoucherRight {
  right: string
  detail: string
}

interface CivicHousingVoucherProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "section-8": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "project-based": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "rapid-rehousing": "border-[#B31942] text-[#B31942]",
  "emergency-housing": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "veterans-voucher": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "disability-voucher": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "shelter-plus-care": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "state-rental-assistance": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

const WAITLIST_COLORS: Record<string, string> = {
  open: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  closed: "border-[#B31942] text-[#B31942]",
  lottery: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicHousingVoucher({ location, language = "en" }: CivicHousingVoucherProps) {
  const [data, setData] = useState<{ programs: VoucherProgram[], rights: VoucherRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/housing-voucher", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load housing voucher info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-foreground" />
            Housing vouchers &amp; rental assistance
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find vouchers" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Voucher holder rights</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">{r.right}</p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.programs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Programs in {location}</p>
              <div className="space-y-1.5">
                {data.programs.map((p, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{p.name}</p>
                      <div className="flex gap-1 flex-wrap">
                        <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                        <Badge variant="outline" className={`text-xs shrink-0 ${WAITLIST_COLORS[p.waitlistStatus]}`}>{p.waitlistStatus}</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Who qualifies:</span> {p.eligibility}</p>
                    {p.waitlistLength && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />Wait: {p.waitlistLength}
                      </p>
                    )}
                    {p.paymentStandard && <p className="text-xs text-muted-foreground flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Payment standard: {p.paymentStandard}</p>}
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
          <p className="text-xs text-muted-foreground">AI-generated. Apply to ALL open waitlists even if waits are long — circumstances change. Contact HUD at hud.gov or call 1-800-955-2232 for housing assistance.</p>
        </CardContent>
      )}
    </Card>
  )
}

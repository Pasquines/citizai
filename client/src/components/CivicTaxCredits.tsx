import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BadgeDollarSign, Sparkles, ExternalLink, DollarSign, Users, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface TaxCredit {
  name: string
  type: "federal" | "state" | "local" | "refundable" | "energy" | "education" | "childcare"
  description: string
  maxAmount: string
  eligibility: string
  claimDeadline?: string
  url?: string
  incomeLimit?: string
}

interface CivicTaxCreditsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  federal: "border-[#B31942] text-[#B31942]",
  state: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  local: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  refundable: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  energy: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  education: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  childcare: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
}

export default function CivicTaxCredits({ location, language = "en" }: CivicTaxCreditsProps) {
  const [credits, setCredits] = useState<TaxCredit[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/tax-credits", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setCredits(data.credits || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load tax credit info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BadgeDollarSign className="h-5 w-5 text-green-500" />
            Tax credits &amp; deductions
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (credits) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!credits && !mutation.isPending ? "Find credits" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && credits && (
        <CardContent>
          {credits.length === 0 ? (
            <p className="text-sm text-muted-foreground">Use the IRS EITC Assistant at irs.gov to check eligibility for federal tax credits.</p>
          ) : (
            <div className="space-y-3">
              {credits.map((c, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{c.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[c.type]}`}>{c.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{c.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="flex items-center gap-1 text-green-600 dark:text-green-400 font-medium">
                      <DollarSign className="h-3 w-3" />Up to {c.maxAmount}
                    </span>
                    {c.incomeLimit && <span className="flex items-center gap-1 text-muted-foreground"><Users className="h-3 w-3" />Income limit: {c.incomeLimit}</span>}
                    {c.claimDeadline && <span className="flex items-center gap-1 text-[#B31942]"><CalendarDays className="h-3 w-3" />Deadline: {c.claimDeadline}</span>}
                  </div>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{c.eligibility}</span></p>
                  {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Claim this credit</a>}
                  {i < credits.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Consult a tax professional or free VITA clinic for personalized tax help.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

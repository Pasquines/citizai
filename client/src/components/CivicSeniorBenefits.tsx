import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Heart, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SeniorBenefit {
  name: string
  type: "social-security" | "medicare" | "medicaid" | "property-tax-freeze" | "prescription-help" | "utility-discount" | "free-transit" | "meal-delivery" | "snap-senior" | "liheap" | "senior-center" | "legal-aid"
  description: string
  ageRequirement: string
  incomeLimit?: string
  benefit: string
  howToEnroll: string
  phone?: string
  url?: string
}

interface CivicSeniorBenefitsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "social-security": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  medicare: "border-[#B31942] text-[#B31942]",
  medicaid: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "property-tax-freeze": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "prescription-help": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "utility-discount": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "free-transit": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "meal-delivery": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "snap-senior": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  liheap: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "senior-center": "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  "legal-aid": "border-cyan-500 text-cyan-700 dark:border-cyan-400 dark:text-cyan-400",
}

export default function CivicSeniorBenefits({ location, language = "en" }: CivicSeniorBenefitsProps) {
  const [benefits, setBenefits] = useState<SeniorBenefit[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/senior-benefits", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setBenefits(data.benefits || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load senior benefits", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#B31942]" />
            Senior benefits &amp; discounts
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (benefits) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!benefits && !mutation.isPending ? "Find benefits" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && benefits && (
        <CardContent>
          {benefits.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 211 or visit benefits.gov to find senior benefits and services in your area.</p>
          ) : (
            <div className="space-y-3">
              {benefits.map((b, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{b.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[b.type]}`}>{b.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{b.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="text-muted-foreground"><span className="font-medium">Age:</span> {b.ageRequirement}</span>
                    {b.incomeLimit && <span className="text-muted-foreground"><span className="font-medium">Income:</span> {b.incomeLimit}</span>}
                  </div>
                  <p className="text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{b.benefit}</p>
                  <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to enroll:</span> {b.howToEnroll}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {b.phone && <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{b.phone}</a>}
                    {b.url && <a href={b.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Enroll / Learn more</a>}
                  </div>
                  {i < benefits.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your local Area Agency on Aging (1-800-677-1116) for comprehensive senior services.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

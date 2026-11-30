import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HeartHandshake, Sparkles, ExternalLink, PhoneCall, DollarSign, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface Benefit {
  name: string
  agency: string
  type: "cash" | "food" | "housing" | "healthcare" | "childcare" | "disability" | "unemployment" | "utility"
  description: string
  maxBenefit: string
  eligibility: string
  applicationUrl?: string
  phone?: string
  localOffice?: string
  processingTime?: string
}

interface CivicSocialBenefitsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  cash: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  food: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  housing: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  healthcare: "border-[#B31942] text-[#B31942]",
  childcare: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  disability: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  unemployment: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  utility: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicSocialBenefits({ location, language = "en" }: CivicSocialBenefitsProps) {
  const [benefits, setBenefits] = useState<Benefit[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/social-benefits", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setBenefits(data.benefits || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load benefits info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-purple-500" />
            Social benefits &amp; assistance
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (benefits) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!benefits && !mutation.isPending ? "Check benefits" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && benefits && (
        <CardContent>
          <div className="bg-foreground/10 dark:bg-foreground/20 rounded-md p-2 mb-3 text-xs">
            <p className="font-semibold flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-green-500" />Quick tip</p>
            <p className="text-muted-foreground">Call 211 or visit benefits.gov to check eligibility for multiple programs at once.</p>
          </div>
          {benefits.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit benefits.gov or call 211 to find programs available in your area.</p>
          ) : (
            <div className="space-y-3">
              {benefits.map((b, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{b.name}</p>
                      <p className="text-xs text-muted-foreground">{b.agency}</p>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[b.type]}`}>{b.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{b.description}</p>
                  <p className="text-xs font-medium text-green-600 dark:text-green-400 flex items-center gap-1">
                    <DollarSign className="h-3 w-3" />Benefit: {b.maxBenefit}
                  </p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{b.eligibility}</span></p>
                  {b.processingTime && <p className="text-xs text-muted-foreground">Processing: {b.processingTime}</p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {b.phone && <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{b.phone}</a>}
                    {b.applicationUrl && <a href={b.applicationUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply online</a>}
                  </div>
                  {b.localOffice && <p className="text-xs text-muted-foreground flex items-start gap-1"><span className="font-medium shrink-0">Local office:</span> {b.localOffice}</p>}
                  {i < benefits.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Eligibility rules change frequently. Verify at benefits.gov or your state benefits portal.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

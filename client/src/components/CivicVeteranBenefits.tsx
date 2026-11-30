import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Star, Sparkles, PhoneCall, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VetBenefit {
  name: string
  type: "health" | "education" | "housing" | "employment" | "disability" | "burial" | "financial"
  description: string
  eligibility: string
  localResource?: string
  phone?: string
  url?: string
}

interface CivicVeteranBenefitsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  health: "border-[#B31942] text-[#B31942]",
  education: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  housing: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  employment: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  disability: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  burial: "border-muted-foreground text-muted-foreground",
  financial: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicVeteranBenefits({ location, language = "en" }: CivicVeteranBenefitsProps) {
  const [benefits, setBenefits] = useState<VetBenefit[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/veteran-benefits", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setBenefits(data.benefits || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load veteran benefits", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-amber-500" />
            Veteran benefits & services
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (benefits) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!benefits && !mutation.isPending ? "Find benefits" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && benefits && (
        <CardContent>
          {benefits.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 1-800-827-1000 (VA Benefits) or visit va.gov for veteran services.</p>
          ) : (
            <div className="space-y-3">
              {benefits.map((b, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{b.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[b.type]}`}>{b.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{b.description}</p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{b.eligibility}</span></p>
                  {b.localResource && (
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Local:</span> {b.localResource}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {b.phone && (
                      <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <PhoneCall className="h-3 w-3" />{b.phone}
                      </a>
                    )}
                    {b.url && (
                      <a href={b.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Learn more
                      </a>
                    )}
                  </div>
                  {i < benefits.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <div className="pt-1 border-t flex flex-wrap gap-3 text-xs">
                <a href="https://www.va.gov" target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                  <ExternalLink className="h-3 w-3" />va.gov
                </a>
                <a href="tel:18008271000" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                  <PhoneCall className="h-3 w-3" />1-800-827-1000
                </a>
              </div>
              <p className="text-xs text-muted-foreground">AI-generated. Verify eligibility and enrollment with your local VA office.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

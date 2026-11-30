import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { veteranServicesResponseSchema } from "@/lib/aiResponse"
import { Loader2, Star, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VetBenefit {
  name: string
  type: "healthcare" | "disability" | "education" | "housing" | "employment" | "mental-health" | "burial" | "dependent" | "crisis" | "legal"
  description: string
  eligibility: string
  annualValue?: string
  howToApply: string
  phone?: string
  url?: string
  applyUrl?: string
}

interface LocalVetResource {
  name: string
  address?: string
  phone?: string
  url?: string
  services: string[]
}

interface CivicVeteranServicesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  healthcare: "border-[#B31942] text-[#B31942]",
  disability: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  education: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  housing: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  employment: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "mental-health": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  burial: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  dependent: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  crisis: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  legal: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicVeteranServices({ location, language = "en" }: CivicVeteranServicesProps) {
  const [data, setData] = useState<{ benefits: VetBenefit[], localResources: LocalVetResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/veteran-services", { location, language })
      const parsed = veteranServicesResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete veteran services response")
      return parsed.data
    },
    onMutate: () => { setData(null); setExpanded(false) },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load veteran services", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-foreground" />
            Veteran benefits &amp; services
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View benefits" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-foreground/10 dark:bg-foreground/20 rounded-md p-2 text-xs">
            <p className="font-semibold text-foreground dark:text-blue-300 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />Veterans Crisis Line — 24/7</p>
            <div className="flex flex-wrap gap-3 mt-0.5">
              <a href="tel:988" className="font-bold text-foreground dark:text-blue-300 hover:underline">Call/text 988, press 1</a>
              <a href="sms:838255&body=VET" className="text-muted-foreground hover:underline">Text 838255</a>
            </div>
          </div>

          {data.benefits.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">VA benefits you may qualify for</p>
              <div className="space-y-2">
                {data.benefits.map((b, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{b.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[b.type]}`}>{b.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{b.description}</p>
                    <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{b.eligibility}</span></p>
                    {b.annualValue && <p className="text-xs text-green-600 dark:text-green-400 font-medium">Value: {b.annualValue}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-foreground dark:text-blue-400 shrink-0 mt-0.5" /><span className="text-muted-foreground">{b.howToApply}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {b.phone && <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{b.phone}</a>}
                      {b.applyUrl && <a href={b.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.localResources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Local veteran resources in {location}</p>
              <div className="space-y-1.5">
                {data.localResources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <p className="text-xs font-medium">{r.name}</p>
                    {r.address && <p className="text-xs text-muted-foreground">{r.address}</p>}
                    {r.services.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {r.services.map((svc, si) => <span key={si} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{svc}</span>)}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit va.gov or call 1-800-827-1000 for official VA benefits information.</p>
        </CardContent>
      )}
    </Card>
  )
}

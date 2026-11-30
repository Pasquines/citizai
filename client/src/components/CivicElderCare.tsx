import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HeartHandshake, Sparkles, ExternalLink, PhoneCall, DollarSign, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ElderCareProgram {
  name: string
  type: "in-home-care" | "adult-day" | "meals" | "caregiver-support" | "transportation" | "housing" | "benefits-counseling" | "memory-care" | "legal" | "ombudsman"
  description: string
  eligibility: string
  cost: string
  waitlist?: boolean
  phone?: string
  url?: string
  address?: string
}

interface CivicElderCareProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "in-home-care": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "adult-day": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  meals: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "caregiver-support": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  transportation: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  housing: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "benefits-counseling": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "memory-care": "border-[#B31942] text-[#B31942]",
  legal: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  ombudsman: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicElderCare({ location, language = "en" }: CivicElderCareProps) {
  const [programs, setPrograms] = useState<ElderCareProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/elder-care", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load elder care resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-purple-500" />
            Elder care &amp; aging services
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (programs) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Find services" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call the Eldercare Locator at 1-800-677-1116 or visit eldercare.acl.gov to find local aging services.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={p.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5" : "text-muted-foreground flex items-center gap-0.5"}>
                      <DollarSign className="h-3 w-3" />{p.cost}
                    </span>
                    {p.waitlist && <span className="text-amber-600 dark:text-amber-400 font-medium">Waitlist may apply</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <div className="border-t pt-2">
                <p className="text-xs font-medium">Eldercare Locator (national): <a href="tel:18006771116" className="text-foreground dark:text-blue-400 hover:underline">1-800-677-1116</a></p>
              </div>
              <p className="text-xs text-muted-foreground">AI-generated. Contact your Area Agency on Aging for verified local elder care services.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

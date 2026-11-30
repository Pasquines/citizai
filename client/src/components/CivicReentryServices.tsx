import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Handshake, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Briefcase, Home } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ReentryService {
  name: string
  type: "housing" | "employment" | "id-restoration" | "benefits-restoration" | "record-sealing" | "substance-treatment" | "mental-health" | "peer-support" | "transitional-housing" | "job-training"
  description: string
  whoItHelps: string
  cost: string
  phone?: string
  url?: string
}

interface ReentryRight {
  right: string
  detail: string
}

interface CivicReentryServicesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  housing: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  employment: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "id-restoration": "border-[#B31942] text-[#B31942]",
  "benefits-restoration": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "record-sealing": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "substance-treatment": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "mental-health": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "peer-support": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "transitional-housing": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "job-training": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicReentryServices({ location, language = "en" }: CivicReentryServicesProps) {
  const [data, setData] = useState<{ services: ReentryService[], rights: ReentryRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/reentry-services", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load reentry services", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Handshake className="h-5 w-5 text-foreground" />
            Reentry services &amp; second chances
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find support" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Rights after release</p>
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

          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Services in {location}</p>
              <div className="space-y-1.5">
                {data.services.map((s, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{s.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[s.type]}`}>{s.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">For:</span> {s.whoItHelps}</p>
                    <p className={`text-xs font-medium ${s.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{s.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{s.phone}</a>}
                      {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get started</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Call 211 or visit reentrycouncil.org to find local reentry services and support organizations near you.</p>
        </CardContent>
      )}
    </Card>
  )
}

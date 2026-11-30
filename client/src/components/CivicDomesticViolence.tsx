import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, LifeBuoy, Sparkles, ExternalLink, PhoneCall, AlertTriangle, MessageSquare } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DVResource {
  name: string
  type: "hotline" | "shelter" | "legal" | "counseling" | "court-services" | "economic-empowerment" | "children-services" | "immigrant-services"
  description: string
  services: string[]
  available24_7: boolean
  phone?: string
  textLine?: string
  chatUrl?: string
  address?: string
  confidential: boolean
  url?: string
  safetyPlanUrl?: string
}

interface CivicDomesticViolenceProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  hotline: "border-[#B31942] text-[#B31942]",
  shelter: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  legal: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  counseling: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "court-services": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "economic-empowerment": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "children-services": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "immigrant-services": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicDomesticViolence({ location, language = "en" }: CivicDomesticViolenceProps) {
  const [resources, setResources] = useState<DVResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/domestic-violence", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-[#B31942]" />
            Domestic violence resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 mb-3">
            <p className="text-xs font-semibold text-[#B31942] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />National DV Hotline — 24/7 free &amp; confidential</p>
            <div className="flex flex-wrap gap-3 mt-1 text-xs">
              <a href="tel:18007997233" className="flex items-center gap-1 font-bold text-[#B31942] hover:underline"><PhoneCall className="h-3.5 w-3.5" />1-800-799-7233</a>
              <a href="sms:741741&body=START" className="flex items-center gap-1 text-muted-foreground hover:underline"><MessageSquare className="h-3.5 w-3.5" />Text START to 741741</a>
              <a href="https://www.thehotline.org/get-help/chat" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-muted-foreground hover:underline"><ExternalLink className="h-3.5 w-3.5" />Live chat</a>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Quick exit: press Esc or close tab quickly if you need to hide your activity.</p>
          </div>

          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 1-800-799-7233 or visit thehotline.org for 24/7 confidential support and local referrals.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{r.name}</p>
                      <div className="flex flex-wrap gap-1.5 mt-0.5">
                        {r.available24_7 && <span className="text-xs text-[#B31942] font-medium">24/7</span>}
                        {r.confidential && <span className="text-xs text-green-600 dark:text-green-400 font-medium">Confidential</span>}
                      </div>
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.services.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.services.map((svc, si) => <span key={si} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{svc}</span>)}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.textLine && <span className="text-muted-foreground flex items-center gap-1"><MessageSquare className="h-3 w-3" />Text: {r.textLine}</span>}
                    {r.chatUrl && <a href={r.chatUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Chat</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. For immediate danger call 911. For 24/7 support call 1-800-799-7233.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

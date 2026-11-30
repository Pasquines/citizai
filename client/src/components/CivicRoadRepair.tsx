import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Construction, Sparkles, ExternalLink, PhoneCall, CheckCircle2, MapPin, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ReportChannel {
  name: string
  type: "311-phone" | "311-app" | "online-portal" | "email" | "in-person" | "social-media"
  available24_7: boolean
  avgResponseTime?: string
  phone?: string
  url?: string
  appName?: string
  notes?: string
}

interface ReportableIssue {
  issue: string
  priority: "emergency" | "high" | "standard" | "low"
  description: string
  whoToCall?: string
}

interface CivicRoadRepairProps {
  location: string
  language?: string
}

const PRIORITY_COLORS: Record<string, string> = {
  emergency: "border-[#B31942] text-[#B31942]",
  high: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  standard: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  low: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

const CHANNEL_COLORS: Record<string, string> = {
  "311-phone": "border-[#B31942] text-[#B31942]",
  "311-app": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "online-portal": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  email: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "in-person": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "social-media": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

export default function CivicRoadRepair({ location, language = "en" }: CivicRoadRepairProps) {
  const [data, setData] = useState<{ channels: ReportChannel[], issues: ReportableIssue[], trackingUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/road-repair", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load road repair info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Construction className="h-5 w-5 text-amber-500" />
            Report potholes &amp; road issues
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "How to report" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.trackingUrl && (
            <a href={data.trackingUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground dark:text-blue-400 hover:underline">
              <MapPin className="h-3.5 w-3.5" />Track your report status
            </a>
          )}

          {data.channels.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">How to report in {location}</p>
              <div className="space-y-1.5">
                {data.channels.map((c, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{c.name}</p>
                      <div className="flex gap-1">
                        {c.available24_7 && <Badge variant="outline" className="text-xs border-green-600 text-green-700 dark:border-green-400 dark:text-green-400">24/7</Badge>}
                        <Badge variant="outline" className={`text-xs ${CHANNEL_COLORS[c.type]}`}>{c.type.replace(/-/g, " ")}</Badge>
                      </div>
                    </div>
                    {c.avgResponseTime && <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Typical response: {c.avgResponseTime}</p>}
                    {c.notes && <p className="text-xs text-muted-foreground">{c.notes}</p>}
                    {c.appName && <p className="text-xs text-muted-foreground">App: {c.appName}</p>}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><PhoneCall className="h-3 w-3" />{c.phone}</a>}
                      {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />File report</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.issues.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Common reportable issues</p>
              <div className="space-y-1">
                {data.issues.map((issue, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    <Badge variant="outline" className={`text-xs shrink-0 mt-0.5 ${PRIORITY_COLORS[issue.priority]}`}>{issue.priority}</Badge>
                    <div>
                      <p className="font-medium">{issue.issue}</p>
                      <p className="text-muted-foreground">{issue.description}</p>
                      {issue.whoToCall && <p className="text-muted-foreground">Contact: {issue.whoToCall}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. For road emergencies (downed power lines, major sink holes), call 911 immediately.</p>
        </CardContent>
      )}
    </Card>
  )
}

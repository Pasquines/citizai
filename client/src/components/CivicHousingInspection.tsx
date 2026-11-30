import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface InspectionType {
  name: string
  type: "rental-inspection" | "building-permit" | "fire-inspection" | "elevator" | "restaurant-health" | "pool" | "electrical" | "plumbing" | "energy-audit"
  description: string
  whenRequired: string
  cost: string
  turnaroundTime?: string
  scheduleUrl?: string
  phone?: string
  url?: string
}

interface TenantRight {
  right: string
  detail: string
}

interface CivicHousingInspectionProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "rental-inspection": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "building-permit": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "fire-inspection": "border-[#B31942] text-[#B31942]",
  elevator: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "restaurant-health": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  pool: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  electrical: "border-yellow-600 text-yellow-700 dark:border-yellow-400 dark:text-yellow-400",
  plumbing: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "energy-audit": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicHousingInspection({ location, language = "en" }: CivicHousingInspectionProps) {
  const [data, setData] = useState<{ inspections: InspectionType[], tenantRights: TenantRight[], complaintUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/housing-inspection", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load inspection info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-teal-500" />
            Housing inspections &amp; tenant rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View guide" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.complaintUrl && (
            <a href={data.complaintUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#B31942] hover:underline">
              <AlertTriangle className="h-3.5 w-3.5" />Report a housing violation
            </a>
          )}

          {data.tenantRights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Key tenant rights in {location}</p>
              <div className="space-y-1">
                {data.tenantRights.map((r, i) => (
                  <div key={i} className="text-xs">
                    <p className="flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="font-medium">{r.right}</span></p>
                    <p className="text-muted-foreground ml-4">{r.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.inspections.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Inspections &amp; permits</p>
              <div className="space-y-2">
                {data.inspections.map((insp, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{insp.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[insp.type]}`}>{insp.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{insp.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span><span className="font-medium">Required when:</span> {insp.whenRequired}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="text-muted-foreground">Fee: {insp.cost}</span>
                      {insp.turnaroundTime && <span className="text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" />{insp.turnaroundTime}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {insp.phone && <a href={`tel:${insp.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{insp.phone}</a>}
                      {insp.scheduleUrl && <a href={insp.scheduleUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Schedule</a>}
                      {insp.url && <a href={insp.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Info</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Contact your city's building department for official inspection requirements and fees.</p>
        </CardContent>
      )}
    </Card>
  )
}

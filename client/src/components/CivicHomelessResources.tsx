import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BedDouble, Sparkles, ExternalLink, PhoneCall, Clock, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HomelessResource {
  name: string
  type: "emergency-shelter" | "transitional" | "permanent-housing" | "day-shelter" | "outreach" | "mental-health" | "detox" | "veterans" | "youth" | "domestic-violence"
  description: string
  availability: "open" | "call-first" | "waitlist" | "referral-only"
  accepts: string[]
  phone: string
  address?: string
  hours?: string
  url?: string
  pets?: boolean
  couples?: boolean
}

interface CivicHomelessResourcesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "emergency-shelter": "border-[#B31942] text-[#B31942]",
  transitional: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "permanent-housing": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "day-shelter": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  outreach: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "mental-health": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  detox: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  veterans: "border-red-700 text-red-700 dark:border-red-400 dark:text-red-400",
  youth: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "domestic-violence": "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
}

const AVAIL_LABELS: Record<string, { label: string; color: string }> = {
  open: { label: "Walk-in", color: "text-green-600 dark:text-green-400" },
  "call-first": { label: "Call first", color: "text-amber-600 dark:text-amber-400" },
  waitlist: { label: "Waitlist", color: "text-orange-600 dark:text-orange-400" },
  "referral-only": { label: "Referral needed", color: "text-muted-foreground" },
}

export default function CivicHomelessResources({ location, language = "en" }: CivicHomelessResourcesProps) {
  const [resources, setResources] = useState<HomelessResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/homeless-resources", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load shelter resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BedDouble className="h-5 w-5 text-orange-500" />
            Shelter &amp; housing crisis
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find shelter" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 mb-3 text-xs">
            <p className="font-semibold text-[#B31942] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />In crisis? Call 211 now</p>
            <p className="text-muted-foreground">211 connects you with emergency shelter, housing assistance, and other urgent services 24/7.</p>
          </div>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 211 or visit 211.org to find emergency shelter near you.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <div className="flex gap-1 shrink-0 items-center flex-wrap">
                      <span className={`text-xs font-medium ${AVAIL_LABELS[r.availability].color}`}>{AVAIL_LABELS[r.availability].label}</span>
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.accepts.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.accepts.map((a, ai) => <span key={ai} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{a}</span>)}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {r.hours && <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{r.hours}</span>}
                    {r.pets && <span className="text-green-600 dark:text-green-400 font-medium">Pets welcome</span>}
                    {r.couples && <span className="text-green-600 dark:text-green-400 font-medium">Couples OK</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Shelter availability changes daily. Always call ahead and use 211.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

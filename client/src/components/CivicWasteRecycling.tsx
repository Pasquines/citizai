import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Trash2, Sparkles, ExternalLink, PhoneCall, CalendarDays, CheckCircle2, XCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RecyclingRule {
  material: string
  accepted: boolean
  notes?: string
  prepInstructions?: string
}

interface WasteService {
  name: string
  type: "curbside" | "drop-off" | "hazmat" | "bulky-items" | "e-waste" | "composting" | "yard-waste" | "shredding-event" | "donation"
  description: string
  schedule?: string
  cost: string
  address?: string
  phone?: string
  url?: string
  bookingUrl?: string
}

interface CivicWasteRecyclingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  curbside: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "drop-off": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  hazmat: "border-[#B31942] text-[#B31942]",
  "bulky-items": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "e-waste": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  composting: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "yard-waste": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "shredding-event": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  donation: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicWasteRecycling({ location, language = "en" }: CivicWasteRecyclingProps) {
  const [data, setData] = useState<{ rules: RecyclingRule[], services: WasteService[], recyclingPortalUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/waste-recycling", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load recycling info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-green-600" />
            Waste &amp; recycling guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "What goes where" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.recyclingPortalUrl && (
            <a href={data.recyclingPortalUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-400 hover:underline">
              <ExternalLink className="h-3.5 w-3.5" />Check your pickup schedule
            </a>
          )}

          {data.rules.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">What goes in the recycling bin?</p>
              <div className="grid grid-cols-1 gap-0.5">
                {data.rules.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs">
                    {r.accepted
                      ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0 mt-0.5" />
                      : <XCircle className="h-3.5 w-3.5 text-[#B31942] shrink-0 mt-0.5" />}
                    <span>
                      <span className={r.accepted ? "font-medium" : "font-medium line-through text-muted-foreground"}>{r.material}</span>
                      {r.notes && <span className="text-muted-foreground ml-1">— {r.notes}</span>}
                      {r.prepInstructions && <span className="text-muted-foreground ml-1">({r.prepInstructions})</span>}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Special waste disposal services</p>
              <div className="space-y-1.5">
                {data.services.map((svc, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{svc.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[svc.type]}`}>{svc.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{svc.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className={svc.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>{svc.cost}</span>
                      {svc.schedule && <span className="text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" />{svc.schedule}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {svc.phone && <a href={`tel:${svc.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{svc.phone}</a>}
                      {svc.url && <a href={svc.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Info</a>}
                      {svc.bookingUrl && <a href={svc.bookingUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Schedule</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Rules vary by city — check your local waste hauler's website for exact accepted materials.</p>
        </CardContent>
      )}
    </Card>
  )
}

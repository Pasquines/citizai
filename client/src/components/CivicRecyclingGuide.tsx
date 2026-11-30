import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Recycle, Sparkles, ExternalLink, CheckCircle, XCircle, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RecyclingData {
  curbsidePickupDay: string
  bulkPickupInfo: string
  accepted: string[]
  notAccepted: string[]
  hazardousWasteInfo: string
  hazardousWasteUrl?: string
  electronicsInfo: string
  compostInfo: string
  lookupUrl?: string
  scheduleUrl?: string
}

interface CivicRecyclingGuideProps {
  location: string
  language?: string
}

export default function CivicRecyclingGuide({ location, language = "en" }: CivicRecyclingGuideProps) {
  const [data, setData] = useState<RecyclingData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/recycling", { location, language })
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
            <Recycle className="h-5 w-5 text-green-500" />
            Recycling & waste guide
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (data) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View guide" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded-md bg-green-50/50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
              <div className="flex items-center gap-1 text-green-700 dark:text-green-400 font-medium mb-0.5">
                <CalendarDays className="h-3 w-3" />Curbside pickup
              </div>
              <p className="text-muted-foreground">{data.curbsidePickupDay}</p>
            </div>
            <div className="p-2 rounded-md bg-muted/40 border">
              <p className="text-muted-foreground font-medium mb-0.5">Bulk/large items</p>
              <p className="text-muted-foreground">{data.bulkPickupInfo}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-1 flex items-center gap-1">
                <CheckCircle className="h-3.5 w-3.5" />Accepted
              </p>
              <ul className="space-y-0.5">
                {data.accepted.map((item, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <CheckCircle className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />{item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#B31942] mb-1 flex items-center gap-1">
                <XCircle className="h-3.5 w-3.5" />Not accepted
              </p>
              <ul className="space-y-0.5">
                {data.notAccepted.map((item, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <XCircle className="h-3 w-3 text-[#B31942] shrink-0 mt-0.5" />{item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <p><span className="font-medium">Hazardous waste:</span> <span className="text-muted-foreground">{data.hazardousWasteInfo}</span></p>
            <p><span className="font-medium">Electronics (e-waste):</span> <span className="text-muted-foreground">{data.electronicsInfo}</span></p>
            <p><span className="font-medium">Compost/green waste:</span> <span className="text-muted-foreground">{data.compostInfo}</span></p>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            {data.lookupUrl && (
              <a href={data.lookupUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <ExternalLink className="h-3 w-3" />Look up my pickup day
              </a>
            )}
            {data.hazardousWasteUrl && (
              <a href={data.hazardousWasteUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                <ExternalLink className="h-3 w-3" />HHW drop-off sites
              </a>
            )}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Check your city's official waste management site for current schedules.</p>
        </CardContent>
      )}
    </Card>
  )
}

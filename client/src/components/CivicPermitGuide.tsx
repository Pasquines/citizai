import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, FileText, Sparkles, ExternalLink, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface Permit {
  name: string
  type: "building" | "business" | "event" | "zoning" | "sign" | "environmental" | "food"
  description: string
  avgCost: string
  avgTimeline: string
  requiredFor: string[]
  applyUrl?: string
  phone?: string
  tips: string
}

interface CivicPermitGuideProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  building: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  business: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  event: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  zoning: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  sign: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  environmental: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  food: "border-[#B31942] text-[#B31942]",
}

export default function CivicPermitGuide({ location, language = "en" }: CivicPermitGuideProps) {
  const [permits, setPermits] = useState<Permit[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/permit-guide", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPermits(data.permits || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load permit info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-amber-500" />
            Local permits guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (permits) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!permits && !mutation.isPending ? "View permits" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && permits && (
        <CardContent>
          {permits.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your city's building or planning department for permit requirements.</p>
          ) : (
            <div className="space-y-3">
              {permits.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><DollarSign className="h-3 w-3 text-green-500" />{p.avgCost}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-foreground" />{p.avgTimeline}</span>
                  </div>
                  {p.requiredFor.length > 0 && (
                    <p className="text-xs"><span className="font-medium">Required for:</span> <span className="text-muted-foreground">{p.requiredFor.join(", ")}</span></p>
                  )}
                  <p className="text-xs text-amber-600 dark:text-amber-400">{p.tips}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.applyUrl && <a href={p.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply online</a>}
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />{p.phone}</a>}
                  </div>
                  {i < permits.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your local permitting office for current fees and requirements.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

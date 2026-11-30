import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Receipt, Sparkles, ExternalLink, CalendarDays, DollarSign, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PropertyTaxData {
  assessor: string
  assessorUrl?: string
  assessorPhone?: string
  taxRateInfo: string
  paymentDueDates: string[]
  payOnlineUrl?: string
  exemptions: Array<{ name: string; description: string; url?: string }>
  appealProcess: string
  appealDeadline?: string
  appealUrl?: string
  seniorFreeze?: string
  lookupUrl?: string
}

interface CivicPropertyTaxProps {
  location: string
  language?: string
}

export default function CivicPropertyTax({ location, language = "en" }: CivicPropertyTaxProps) {
  const [data, setData] = useState<PropertyTaxData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/property-tax", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load property tax info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-amber-500" />
            Property tax guide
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
          <div className="text-xs space-y-1">
            <p><span className="font-medium">Assessor:</span> <span className="text-muted-foreground">{data.assessor}</span></p>
            <p><span className="font-medium">Tax rate info:</span> <span className="text-muted-foreground">{data.taxRateInfo}</span></p>
          </div>

          {data.paymentDueDates.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-[#B31942]" />Payment due dates
              </p>
              <div className="flex flex-wrap gap-2">
                {data.paymentDueDates.map((d, i) => (
                  <span key={i} className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">{d}</span>
                ))}
              </div>
            </div>
          )}

          {data.exemptions.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1">
                <DollarSign className="h-3.5 w-3.5 text-green-500" />Tax exemptions & reductions
              </p>
              <div className="space-y-1">
                {data.exemptions.map((e, i) => (
                  <div key={i}>
                    <p className="text-xs font-medium">{e.name}</p>
                    <p className="text-xs text-muted-foreground">{e.description}</p>
                    {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply</a>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold mb-0.5 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />How to appeal your assessment
            </p>
            <p className="text-xs text-muted-foreground">{data.appealProcess}</p>
            {data.appealDeadline && <p className="text-xs text-[#B31942] mt-0.5">Appeal deadline: {data.appealDeadline}</p>}
          </div>

          {data.seniorFreeze && (
            <p className="text-xs"><span className="font-medium">Senior/senior freeze:</span> <span className="text-muted-foreground">{data.seniorFreeze}</span></p>
          )}

          <div className="flex flex-wrap gap-3 text-xs pt-1 border-t">
            {data.lookupUrl && <a href={data.lookupUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Look up my property</a>}
            {data.payOnlineUrl && <a href={data.payOnlineUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Pay online</a>}
            {data.appealUrl && <a href={data.appealUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Appeal form</a>}
            {data.assessorUrl && <a href={data.assessorUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Assessor website</a>}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Contact your county assessor for your specific bill.</p>
        </CardContent>
      )}
    </Card>
  )
}

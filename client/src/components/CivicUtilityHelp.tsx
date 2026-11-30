import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Zap, Sparkles, ExternalLink, PhoneCall, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface UtilityInfo {
  name: string
  type: "electric" | "gas" | "water" | "sewer" | "trash" | "internet"
  provider: string
  avgMonthlyBill: string
  billingCycle: string
  startServiceUrl?: string
  payOnlineUrl?: string
  phone?: string
  assistanceProgram?: string
  assistanceUrl?: string
  outageUrl?: string
}

interface CivicUtilityHelpProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  electric: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  gas: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  water: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  sewer: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  trash: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  internet: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicUtilityHelp({ location, language = "en" }: CivicUtilityHelpProps) {
  const [utilities, setUtilities] = useState<UtilityInfo[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/utilities", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setUtilities(data.utilities || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load utility info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-500" />
            Local utilities guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (utilities) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!utilities && !mutation.isPending ? "View utilities" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && utilities && (
        <CardContent>
          {utilities.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your city hall for local utility provider information.</p>
          ) : (
            <div className="space-y-3">
              {utilities.map((u, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{u.provider}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[u.type]}`}>{u.type}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 text-green-600 dark:text-green-400"><DollarSign className="h-3 w-3" />Avg: {u.avgMonthlyBill}/mo</span>
                    <span>{u.billingCycle}</span>
                  </div>
                  {u.assistanceProgram && (
                    <p className="text-xs"><span className="font-medium">Assistance:</span> <span className="text-muted-foreground">{u.assistanceProgram}</span></p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {u.phone && <a href={`tel:${u.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{u.phone}</a>}
                    {u.startServiceUrl && <a href={u.startServiceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Start service</a>}
                    {u.payOnlineUrl && <a href={u.payOnlineUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Pay bill</a>}
                    {u.outageUrl && <a href={u.outageUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Outage map</a>}
                    {u.assistanceUrl && <a href={u.assistanceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Get assistance</a>}
                  </div>
                  {i < utilities.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify rates and assistance programs with each provider.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

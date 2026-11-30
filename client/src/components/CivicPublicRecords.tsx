import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, FolderOpen, Sparkles, ExternalLink, Clock, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PublicRecordsData {
  stateLaw: string
  requestDeadline: string
  responseTime: string
  exemptions: string[]
  howToRequest: string[]
  onlinePortalUrl?: string
  emailContact?: string
  faxNumber?: string
  requiredInfo: string[]
  appealProcess: string
  feeInfo: string
  proTips: string[]
}

interface CivicPublicRecordsProps {
  location: string
  language?: string
}

export default function CivicPublicRecords({ location, language = "en" }: CivicPublicRecordsProps) {
  const [data, setData] = useState<PublicRecordsData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/public-records", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load public records info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5 text-foreground" />
            Public records requests
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "How to request" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">State law</p>
              <p className="font-medium">{data.stateLaw}</p>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="text-muted-foreground">Response time</p>
              <p className="font-medium flex items-center gap-1"><Clock className="h-3 w-3 text-amber-500" />{data.responseTime}</p>
            </div>
            <div className="bg-muted rounded-md p-2 col-span-2">
              <p className="text-muted-foreground">Fees</p>
              <p className="font-medium">{data.feeInfo}</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold mb-1">How to file a request</p>
            <ol className="space-y-0.5">
              {data.howToRequest.map((step, i) => (
                <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <span className="shrink-0 text-foreground font-bold">{i + 1}.</span>{step}
                </li>
              ))}
            </ol>
          </div>

          <div>
            <p className="text-xs font-semibold mb-1">Include in your request</p>
            <ul className="space-y-0.5">
              {data.requiredInfo.map((item, i) => (
                <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                  <span className="text-foreground shrink-0 mt-0.5">•</span>{item}
                </li>
              ))}
            </ul>
          </div>

          {data.exemptions.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 text-amber-500" />Common exemptions (may be withheld)
              </p>
              <div className="flex flex-wrap gap-1">
                {data.exemptions.map((e, i) => (
                  <span key={i} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{e}</span>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold mb-0.5">Appeal process</p>
            <p className="text-xs text-muted-foreground">{data.appealProcess}</p>
          </div>

          {data.proTips.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5">Pro tips</p>
              <ul className="space-y-0.5">
                {data.proTips.map((tip, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-green-500 shrink-0 mt-0.5">•</span>{tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3 text-xs pt-1 border-t">
            {data.onlinePortalUrl && <a href={data.onlinePortalUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Online request portal</a>}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Check your city/county clerk's website for the official records request process.</p>
        </CardContent>
      )}
    </Card>
  )
}

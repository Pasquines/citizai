import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, ShieldCheck, AlertTriangle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface TenantRightsData {
  state: string
  noticeToVacate: string
  securityDeposit: string
  rentIncreaseNotice: string
  habitabilityRights: string[]
  evictionProtections: string[]
  legalAid: Array<{ name: string; phone?: string; url?: string }>
  housingCourt?: string
  housingCourtUrl?: string
  reportUrl?: string
  keyLaws: string[]
}

interface CivicTenantRightsProps {
  location: string
  language?: string
}

export default function CivicTenantRights({ location, language = "en" }: CivicTenantRightsProps) {
  const [data, setData] = useState<TenantRightsData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/tenant-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load tenant rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-foreground" />
            Tenant rights guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-2 text-xs">
            <div className="bg-muted rounded-md p-2">
              <p className="font-semibold mb-0.5">Notice to vacate</p>
              <p className="text-muted-foreground">{data.noticeToVacate}</p>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="font-semibold mb-0.5">Security deposit</p>
              <p className="text-muted-foreground">{data.securityDeposit}</p>
            </div>
            <div className="bg-muted rounded-md p-2">
              <p className="font-semibold mb-0.5">Rent increase notice</p>
              <p className="text-muted-foreground">{data.rentIncreaseNotice}</p>
            </div>
          </div>

          {data.habitabilityRights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-green-500" />Your habitability rights
              </p>
              <ul className="space-y-0.5">
                {data.habitabilityRights.map((r, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-green-500 shrink-0 mt-0.5">•</span>{r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.evictionProtections.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />Eviction protections
              </p>
              <ul className="space-y-0.5">
                {data.evictionProtections.map((p, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-amber-500 shrink-0 mt-0.5">•</span>{p}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.keyLaws.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-0.5">Key laws &amp; statutes</p>
              <div className="flex flex-wrap gap-1.5">
                {data.keyLaws.map((law, i) => (
                  <span key={i} className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded">{law}</span>
                ))}
              </div>
            </div>
          )}

          {data.legalAid.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Get legal help</p>
              <div className="space-y-1">
                {data.legalAid.map((org, i) => (
                  <div key={i} className="flex flex-wrap gap-3 text-xs">
                    <span className="font-medium">{org.name}</span>
                    {org.phone && <a href={`tel:${org.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{org.phone}</a>}
                    {org.url && <a href={org.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 text-xs pt-1 border-t">
            {data.reportUrl && <a href={data.reportUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline"><ExternalLink className="h-3 w-3" />File a complaint</a>}
            {data.housingCourtUrl && <a href={data.housingCourtUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Housing court</a>}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Consult a tenant attorney for advice about your specific situation.</p>
        </CardContent>
      )}
    </Card>
  )
}

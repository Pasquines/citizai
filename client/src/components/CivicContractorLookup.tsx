import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HardHat, Sparkles, ExternalLink, AlertTriangle, CheckCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ContractorTip {
  category: string
  tips: string[]
}

interface ContractorLookupInfo {
  licenseBoard: string
  lookupUrl?: string
  verificationSteps: string[]
  redFlags: string[]
  contractTips: string[]
  commonScams: string[]
  bondInsuranceNote: string
}

interface CivicContractorLookupProps {
  location: string
  language?: string
}

export default function CivicContractorLookup({ location, language = "en" }: CivicContractorLookupProps) {
  const [info, setInfo] = useState<ContractorLookupInfo | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/contractor-lookup", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setInfo(data); setExpanded(true) },
    onError: () => toast({ title: "Could not load contractor info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HardHat className="h-5 w-5 text-amber-500" />
            Verify a contractor
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (info) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!info && !mutation.isPending ? "How to verify" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && info && (
        <CardContent className="space-y-3">
          <div className="p-2.5 rounded-md border bg-foreground/5 border-foreground/20">
            <p className="text-xs font-semibold">{info.licenseBoard}</p>
            {info.lookupUrl && (
              <a href={info.lookupUrl} target="_blank" rel="noopener noreferrer"
                className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline mt-0.5">
                <ExternalLink className="h-3 w-3" />Verify license online
              </a>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold mb-1.5 flex items-center gap-1">
              <CheckCircle className="h-3.5 w-3.5 text-green-500" />Verification steps
            </p>
            <ol className="space-y-0.5">
              {info.verificationSteps.map((step, i) => (
                <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <span className="shrink-0 font-bold text-foreground dark:text-blue-400">{i + 1}.</span>{step}
                </li>
              ))}
            </ol>
          </div>

          <div>
            <p className="text-xs font-semibold mb-1.5 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 text-[#B31942]" />Red flags to watch for
            </p>
            <ul className="space-y-0.5">
              {info.redFlags.map((flag, i) => (
                <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <span className="shrink-0 text-[#B31942]">·</span>{flag}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold mb-1">Contract tips</p>
            <ul className="space-y-0.5">
              {info.contractTips.map((tip, i) => (
                <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                  <CheckCircle className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />{tip}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-2 rounded-md bg-muted/40 border">
            <p className="text-xs font-medium">Bond & insurance</p>
            <p className="text-xs text-muted-foreground mt-0.5">{info.bondInsuranceNote}</p>
          </div>

          <p className="text-xs text-muted-foreground">AI-generated guidance. Always verify licenses directly with the state licensing board.</p>
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Scale, Sparkles, PhoneCall, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LegalAidOrg {
  name: string
  areas: string[]
  free: boolean
  incomeLimit?: string
  description: string
  phone?: string
  url?: string
}

interface CivicLegalAidProps {
  location: string
  language?: string
}

const AREA_COLORS: Record<string, string> = {
  housing: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  family: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  immigration: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  employment: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "consumer-debt": "border-[#B31942] text-[#B31942]",
  benefits: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  criminal: "border-muted-foreground text-muted-foreground",
}

export default function CivicLegalAid({ location, language = "en" }: CivicLegalAidProps) {
  const [orgs, setOrgs] = useState<LegalAidOrg[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/legal-aid", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setOrgs(data.organizations || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load legal aid resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-foreground" />
            Free legal aid
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (orgs) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!orgs && !mutation.isPending ? "Find legal help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && orgs && (
        <CardContent>
          {orgs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No results. Call 211 or visit lawhelp.org to find free legal help in your state.</p>
          ) : (
            <div className="space-y-3">
              {orgs.map((org, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{org.name}</p>
                    {org.free && <Badge variant="secondary" className="text-xs text-green-700 dark:text-green-400 shrink-0">Free</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {org.areas.map((area, ai) => (
                      <Badge key={ai} variant="outline" className={`text-xs ${AREA_COLORS[area.toLowerCase().replace(/\s/g, "-")] ?? "border-muted-foreground text-muted-foreground"}`}>
                        {area}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">{org.description}</p>
                  {org.incomeLimit && (
                    <p className="text-xs"><span className="font-medium">Income limit:</span> <span className="text-muted-foreground">{org.incomeLimit}</span></p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {org.phone && (
                      <a href={`tel:${org.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <PhoneCall className="h-3 w-3" />{org.phone}
                      </a>
                    )}
                    {org.url && (
                      <a href={org.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Website
                      </a>
                    )}
                  </div>
                  {i < orgs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <div className="pt-1 border-t text-xs text-muted-foreground space-y-0.5">
                <p>Also try: <a href="https://www.lawhelp.org" target="_blank" rel="noopener noreferrer" className="text-foreground dark:text-blue-400 hover:underline">lawhelp.org</a> · Dial 211 · Your state bar's lawyer referral service</p>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

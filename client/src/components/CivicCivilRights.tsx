import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Shield, Sparkles, ExternalLink, PhoneCall, AlertTriangle, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CivilRightResource {
  category: string
  type: "know-your-rights" | "complaint" | "legal-aid" | "hotline" | "federal-agency" | "state-agency" | "advocacy"
  description: string
  rights: string[]
  howToComplain?: string
  phone?: string
  url?: string
  onlineComplaintUrl?: string
}

interface CivicCivilRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "know-your-rights": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  complaint: "border-[#B31942] text-[#B31942]",
  "legal-aid": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  hotline: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "federal-agency": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "state-agency": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  advocacy: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicCivilRights({ location, language = "en" }: CivicCivilRightsProps) {
  const [resources, setResources] = useState<CivilRightResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/civil-rights", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load civil rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#B31942]" />
            Civil rights &amp; protections
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 mb-3 text-xs">
            <p className="font-semibold text-[#B31942] flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />If you believe your rights were violated</p>
            <p className="text-muted-foreground">Document everything. You have the right to file a complaint with the appropriate government agency at no cost.</p>
          </div>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit the ACLU (aclu.org) or your state's civil rights division to learn about your rights.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.category}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.rights.length > 0 && (
                    <div className="space-y-0.5">
                      {r.rights.map((right, ri) => (
                        <p key={ri} className="text-xs flex items-start gap-1">
                          <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                          <span className="text-muted-foreground">{right}</span>
                        </p>
                      ))}
                    </div>
                  )}
                  {r.howToComplain && <p className="text-xs"><span className="font-medium">How to complain:</span> <span className="text-muted-foreground">{r.howToComplain}</span></p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    {r.onlineComplaintUrl && <a href={r.onlineComplaintUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />File complaint</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Consult the ACLU, EEOC, HUD, or a civil rights attorney for legal advice.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

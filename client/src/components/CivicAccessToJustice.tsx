import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Scale, Sparkles, ExternalLink, PhoneCall, BookOpen } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface JusticeResource {
  name: string
  type: "legal-aid" | "self-help" | "mediation" | "pro-bono" | "courthouse" | "law-library" | "ombudsman"
  practiceAreas: string[]
  description: string
  cost: string
  phone?: string
  url?: string
  eligibility?: string
}

interface CivicAccessToJusticeProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "self-help": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  mediation: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "pro-bono": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  courthouse: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "law-library": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  ombudsman: "border-[#B31942] text-[#B31942]",
}

export default function CivicAccessToJustice({ location, language = "en" }: CivicAccessToJusticeProps) {
  const [resources, setResources] = useState<JusticeResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/access-to-justice", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load legal resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-amber-500" />
            Access to justice
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find legal help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your state bar's lawyer referral service for legal assistance options.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.practiceAreas.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.practiceAreas.map((area, ai) => (
                        <span key={ai} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{area}</span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={r.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>{r.cost}</span>
                    {r.eligibility && <span className="text-muted-foreground">{r.eligibility}</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Get help</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Always verify current eligibility and services directly with each organization.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Globe2, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ImmigrantResource {
  name: string
  type: "legal-aid" | "daca" | "naturalization" | "workforce" | "health" | "education" | "emergency-fund" | "know-your-rights" | "community-org" | "translation"
  description: string
  servesLanguages?: string[]
  cost: string
  phone?: string
  url?: string
  address?: string
}

interface KnowYourRight {
  right: string
  detail: string
}

interface CivicImmigrantServicesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  daca: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  naturalization: "border-[#B31942] text-[#B31942]",
  workforce: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  health: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  education: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "emergency-fund": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "know-your-rights": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "community-org": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  translation: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicImmigrantServices({ location, language = "en" }: CivicImmigrantServicesProps) {
  const [data, setData] = useState<{ resources: ImmigrantResource[], rights: KnowYourRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/immigrant-services", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load immigrant services", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-[#B31942]" />
            Immigrant &amp; new resident services
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5 text-amber-500" />Know your rights</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="text-xs">
                    <p className="flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="font-medium">{r.right}</span></p>
                    <p className="text-muted-foreground ml-4">{r.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Local resources in {location}</p>
              <div className="space-y-2">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.servesLanguages && r.servesLanguages.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {r.servesLanguages.map((lang, li) => <span key={li} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{lang}</span>)}
                      </div>
                    )}
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                    {i < data.resources.length - 1 && <div className="border-b pt-1" />}
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit immigrationadvocates.org for a vetted directory of free immigration legal help.</p>
        </CardContent>
      )}
    </Card>
  )
}

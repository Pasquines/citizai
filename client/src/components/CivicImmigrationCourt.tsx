import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Globe, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ImmigrationResource {
  name: string
  type: "legal-aid" | "immigration-court" | "bond-hearing" | "asylum" | "know-your-rights" | "daca" | "naturalization" | "consulate" | "hotline" | "pro-bono"
  description: string
  cost: string
  languages?: string[]
  phone?: string
  url?: string
  address?: string
}

interface ImmigrationRight {
  right: string
  detail: string
  important: boolean
}

interface CivicImmigrationCourtProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "immigration-court": "border-[#B31942] text-[#B31942]",
  "bond-hearing": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  asylum: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "know-your-rights": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  daca: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  naturalization: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  consulate: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  hotline: "border-[#B31942] text-[#B31942]",
  "pro-bono": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicImmigrationCourt({ location, language = "en" }: CivicImmigrationCourtProps) {
  const [data, setData] = useState<{ resources: ImmigrationResource[], rights: ImmigrationRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/immigration-court", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load immigration resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-foreground" />
            Immigration &amp; deportation defense
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find legal help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-foreground/10 dark:bg-foreground/20 rounded-md p-2 text-xs">
            <p className="font-semibold text-foreground dark:text-blue-300">Know your rights</p>
            <p className="text-muted-foreground mt-0.5">Everyone has the right to remain silent and to an attorney. You do not have to open the door without a warrant signed by a judge.</p>
          </div>

          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Constitutional rights for everyone</p>
              <div className="space-y-1">
                {data.rights.map((r, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    {r.important
                      ? <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />
                      : <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />}
                    <div>
                      <p className="font-medium">{r.right}</p>
                      <p className="text-muted-foreground">{r.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Resources in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    {r.languages && r.languages.length > 0 && (
                      <p className="text-xs text-muted-foreground">Languages: {r.languages.join(", ")}</p>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Contact the National Immigration Legal Services hotline at 1-800-354-0365 or visit ilrc.org for official immigration legal resources.</p>
        </CardContent>
      )}
    </Card>
  )
}

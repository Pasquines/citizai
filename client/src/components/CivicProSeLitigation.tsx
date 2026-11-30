import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Gavel, Sparkles, ExternalLink, PhoneCall, CheckCircle2, BookOpen } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ProSeResource {
  topic: string
  type: "when-to-go-pro-se" | "court-forms" | "legal-research" | "filing-fees" | "service-of-process" | "discovery" | "motions" | "trial-prep" | "self-help-center" | "unbundled-legal"
  description: string
  localDetail?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicProSeLitigationProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "when-to-go-pro-se": "border-[#B31942] text-[#B31942]",
  "court-forms": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "legal-research": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "filing-fees": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "service-of-process": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  discovery: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  motions: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "trial-prep": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "self-help-center": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "unbundled-legal": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicProSeLitigation({ location, language = "en" }: CivicProSeLitigationProps) {
  const [data, setData] = useState<{ resources: ProSeResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/pro-se-litigation", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load pro se litigation info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Gavel className="h-5 w-5 text-foreground" />
            Representing yourself in court — pro se litigation guide
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Get guidance" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-2 text-xs">
            <p className="text-amber-700 dark:text-amber-400">Pro se (self-represented) litigants are held to the same procedural rules as attorneys. Courts cannot give you legal advice, but Self-Help Centers can help with forms. Strongly consider an attorney for complex matters — many offer free consultations.</p>
          </div>
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Pro se resources in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.localDetail && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.localDetail}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{r.howToAccess}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get forms / help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Free court forms: your state courts website (search "{location} court self-help"). LawHelp.org. Legal Services Corporation: lsc.gov/find-legal-aid. Unbundled legal services: hire an attorney just for document review or coaching — cheaper than full representation. Fee waivers (IFP) available if you can't afford filing fees.</p>
        </CardContent>
      )}
    </Card>
  )
}

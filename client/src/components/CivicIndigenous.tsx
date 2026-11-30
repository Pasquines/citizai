import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Sun, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface IndigenousResource {
  name: string
  type: "health-services" | "education" | "legal-rights" | "tribal-government" | "housing" | "economic-development" | "cultural-preservation" | "land-rights" | "voting-rights"
  description: string
  eligibility?: string
  cost: string
  howToAccess: string
  phone?: string
  url?: string
}

interface CivicIndigenousProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "health-services": "border-[#B31942] text-[#B31942]",
  education: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "legal-rights": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "tribal-government": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  housing: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "economic-development": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "cultural-preservation": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "land-rights": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "voting-rights": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicIndigenous({ location, language = "en" }: CivicIndigenousProps) {
  const [data, setData] = useState<{ resources: IndigenousResource[], tribes?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/indigenous", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load indigenous resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Sun className="h-5 w-5 text-amber-600" />
            Indigenous &amp; tribal community resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Find tribal resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.tribes && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-md p-2"><span className="font-medium">Tribal nations in or near {location}:</span> {data.tribes}</p>
          )}
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Programs for Native American &amp; tribal community members</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.eligibility && <p className="text-xs text-muted-foreground"><span className="font-medium">Who:</span> {r.eligibility}</p>}
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Access:</span> {r.howToAccess}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Indian Health Service: ihs.gov. BIA tribal directory: bia.gov. Native American Rights Fund legal help: narf.org. NCAI policy advocacy: ncai.org.</p>
        </CardContent>
      )}
    </Card>
  )
}

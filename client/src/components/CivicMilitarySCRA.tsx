import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Star, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Shield } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SCRARight {
  right: string
  type: "interest-cap" | "eviction-protection" | "lease-termination" | "mortgage" | "auto-repossession" | "storage" | "court-stay" | "default-judgment" | "voter-registration" | "sba-resource"
  description: string
  stateBonus?: string
  howToExercise: string
  cost: string
  url?: string
  phone?: string
}

interface CivicMilitarySCRAProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "interest-cap": "border-[#B31942] text-[#B31942]",
  "eviction-protection": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "lease-termination": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  mortgage: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "auto-repossession": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  storage: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "court-stay": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "default-judgment": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "voter-registration": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "sba-resource": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicMilitarySCRA({ location, language = "en" }: CivicMilitarySCRAProps) {
  const [data, setData] = useState<{ rights: SCRARight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/military-scra", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load SCRA info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-[#B31942]" />
            Military SCRA rights — servicemember civil relief
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know SCRA rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="bg-blue-50 dark:bg-blue-950/30 rounded-md p-2 text-xs">
            <p className="text-foreground dark:text-blue-400">The Servicemembers Civil Relief Act (SCRA) protects active-duty military, National Guard (when federally ordered), and reservists called to active duty. Many protections kick in automatically — but you must notify your creditors/landlord in writing with orders.</p>
          </div>
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">SCRA &amp; military rights for {location} servicemembers</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.right}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateBonus && <p className="text-xs text-muted-foreground"><span className="font-medium">{location} bonus:</span> {r.stateBonus}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How:</span> {r.howToExercise}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. JAG legal assistance: free for all active-duty servicemembers — contact your installation JAG office. SCRA violations: file with DOJ at servicemembers.gov or call 1-800-342-9647 (Military OneSource). {location} may have additional state protections beyond SCRA.</p>
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PawPrint, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface AnimalRight {
  topic: string
  type: "cruelty-reporting" | "fighting-ring" | "abandonment" | "dogfighting" | "pet-in-heat" | "livestock-welfare" | "hoarding" | "tenant-pet-rights" | "service-animal" | "wildlife-protection"
  description: string
  stateRule?: string
  howToReport: string
  cost: string
  url?: string
  phone?: string
}

interface CivicAnimalRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "cruelty-reporting": "border-[#B31942] text-[#B31942]",
  "fighting-ring": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  abandonment: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  dogfighting: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "pet-in-heat": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "livestock-welfare": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  hoarding: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "tenant-pet-rights": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "service-animal": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "wildlife-protection": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicAnimalRights({ location, language = "en" }: CivicAnimalRightsProps) {
  const [data, setData] = useState<{ rights: AnimalRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/animal-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load animal rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <PawPrint className="h-5 w-5 text-amber-600" />
            Animal welfare laws — report cruelty &amp; know your rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know animal laws" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Animal welfare laws in {location}</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to report/act:</span> {r.howToReport}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Report / learn</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. ASPCA: aspca.org/animal-cruelty/report-animal-cruelty. Humane Society: humanesociety.org. Animal Fighting Tip Line: 1-877-TIPS-HSI. Animal cruelty is a felony in all 50 states. If you see an animal in a hot car, call 911 immediately — many states allow breaking the window to save the animal.</p>
        </CardContent>
      )}
    </Card>
  )
}

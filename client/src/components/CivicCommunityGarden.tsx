import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Leaf, Sparkles, ExternalLink, PhoneCall, CheckCircle2, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface GardenResource {
  name: string
  type: "community-plot" | "urban-farm" | "seed-library" | "composting" | "food-forest" | "school-garden" | "grow-grant" | "master-gardener" | "tool-lending"
  description: string
  eligibility?: string
  waitlist?: boolean
  fee?: string
  howToJoin: string
  location?: string
  phone?: string
  url?: string
}

interface CivicCommunityGardenProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "community-plot": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "urban-farm": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "seed-library": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  composting: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "food-forest": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "school-garden": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "grow-grant": "border-[#B31942] text-[#B31942]",
  "master-gardener": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "tool-lending": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicCommunityGarden({ location, language = "en" }: CivicCommunityGardenProps) {
  const [data, setData] = useState<{ resources: GardenResource[], tip?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/community-garden", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load community garden info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-600" />
            Community gardens, urban farms &amp; seed libraries
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Grow your own food" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.tip && (
            <p className="text-xs text-muted-foreground bg-muted/40 rounded-md p-2">{data.tip}</p>
          )}
          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Growing programs in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <div className="flex gap-1 flex-wrap">
                        <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                        {r.waitlist && <Badge variant="outline" className="text-xs border-amber-500 text-amber-700 dark:text-amber-400">Waitlist</Badge>}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.eligibility && <p className="text-xs text-muted-foreground"><span className="font-medium">Who:</span> {r.eligibility}</p>}
                    {r.location && <p className="text-xs text-muted-foreground flex items-center gap-0.5"><MapPin className="h-3 w-3" />{r.location}</p>}
                    {r.fee && <p className={`text-xs font-medium ${r.fee === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.fee}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">Join:</span> {r.howToJoin}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Find community gardens at communitygardens.org or your city's parks department. USDA Community Food Projects grants fund new gardens. Many public libraries now host free seed libraries.</p>
        </CardContent>
      )}
    </Card>
  )
}

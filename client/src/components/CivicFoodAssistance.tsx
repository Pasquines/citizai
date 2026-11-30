import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, UtensilsCrossed, Sparkles, ExternalLink, PhoneCall, MapPin, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface FoodResource {
  name: string
  type: "food-bank" | "snap" | "wic" | "free-meals" | "community-fridge" | "school-meals" | "senior-meals"
  description: string
  eligibility: string
  address?: string
  hours?: string
  phone?: string
  url?: string
  free?: boolean
}

interface CivicFoodAssistanceProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "food-bank": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  snap: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  wic: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  "free-meals": "border-[#B31942] text-[#B31942]",
  "community-fridge": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "school-meals": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "senior-meals": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicFoodAssistance({ location, language = "en" }: CivicFoodAssistanceProps) {
  const [resources, setResources] = useState<FoodResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/food-assistance", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load food resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-amber-500" />
            Food assistance programs
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 2-1-1 or visit findhelp.org for local food resources.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                      {r.free && <Badge variant="secondary" className="text-xs text-green-700 dark:text-green-400">Free</Badge>}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{r.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {r.address && <span className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" />{r.address}</span>}
                    {r.hours && <span className="flex items-center gap-1"><Clock className="h-3 w-3 shrink-0" />{r.hours}</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <div className="pt-1 border-t">
                <p className="text-xs text-muted-foreground">Call <a href="tel:211" className="text-foreground dark:text-blue-400 hover:underline font-medium">2-1-1</a> to find local food assistance near you.</p>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

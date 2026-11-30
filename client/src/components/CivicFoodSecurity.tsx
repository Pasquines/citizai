import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Apple, Sparkles, ExternalLink, PhoneCall, Clock, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface FoodResource {
  name: string
  type: "food-pantry" | "soup-kitchen" | "snap-enrollment" | "wic" | "senior-meals" | "school-meals" | "community-garden" | "gleaning" | "produce-market"
  description: string
  address?: string
  neighborhood?: string
  hours?: string
  requirements?: string
  cost: string
  phone?: string
  url?: string
  languages?: string[]
}

interface CivicFoodSecurityProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "food-pantry": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "soup-kitchen": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "snap-enrollment": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  wic: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "senior-meals": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "school-meals": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "community-garden": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  gleaning: "border-[#B31942] text-[#B31942]",
  "produce-market": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicFoodSecurity({ location, language = "en" }: CivicFoodSecurityProps) {
  const [resources, setResources] = useState<FoodResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/food-security", { location, language })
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
            <Apple className="h-5 w-5 text-green-500" />
            Food security resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find food" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-md p-2 mb-3 text-xs">
            <p className="text-green-700 dark:text-green-300">Call <span className="font-bold">211</span> or text your zip code to <span className="font-bold">898-211</span> to find food resources near you.</p>
          </div>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit feedingamerica.org or call 211 to locate food banks and pantries near you.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.address && <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{r.address}</p>}
                  {r.hours && <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />{r.hours}</p>}
                  {r.requirements && <p className="text-xs"><span className="font-medium">Requirements:</span> <span className="text-muted-foreground">{r.requirements}</span></p>}
                  <p className="text-xs font-medium text-green-600 dark:text-green-400">{r.cost}</p>
                  {r.languages && r.languages.length > 0 && (
                    <p className="text-xs text-muted-foreground">Languages: {r.languages.join(", ")}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Hours and availability change frequently. Call ahead before visiting.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

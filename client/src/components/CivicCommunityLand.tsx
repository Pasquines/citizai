import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Trees, Sparkles, ExternalLink, PhoneCall, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CommunityResource {
  name: string
  type: "community-land-trust" | "community-garden" | "urban-farm" | "tool-library" | "food-forest" | "maker-space" | "cooperative"
  description: string
  eligibility: string
  cost: string
  phone?: string
  url?: string
  address?: string
}

interface CivicCommunityLandProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "community-land-trust": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "community-garden": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "urban-farm": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "tool-library": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "food-forest": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "maker-space": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  cooperative: "border-[#B31942] text-[#B31942]",
}

export default function CivicCommunityLand({ location, language = "en" }: CivicCommunityLandProps) {
  const [resources, setResources] = useState<CommunityResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/community-resources", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load community resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Trees className="h-5 w-5 text-green-600 dark:text-green-400" />
            Community spaces &amp; land
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find spaces" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your parks department for community garden plots and shared spaces.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.address && <p className="text-xs text-muted-foreground">{r.address}</p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={r.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>
                      <DollarSign className="inline h-3 w-3" />{r.cost}
                    </span>
                    <span className="text-muted-foreground">{r.eligibility}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact each organization for current availability and membership requirements.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

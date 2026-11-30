import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HandHeart, Sparkles, ExternalLink, PhoneCall, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface MutualAidNetwork {
  name: string
  type: "mutual-aid" | "food-pantry" | "community-fridge" | "free-store" | "tool-share" | "skill-share" | "ride-share" | "childcare-coop"
  description: string
  needs: string[]
  offers: string[]
  howToJoin: string
  phone?: string
  url?: string
  socialMedia?: string
  address?: string
  neighborhood?: string
}

interface CivicMutualAidProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "mutual-aid": "border-[#B31942] text-[#B31942]",
  "food-pantry": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "community-fridge": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "free-store": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "tool-share": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "skill-share": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "ride-share": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "childcare-coop": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicMutualAid({ location, language = "en" }: CivicMutualAidProps) {
  const [networks, setNetworks] = useState<MutualAidNetwork[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/mutual-aid", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setNetworks(data.networks || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load mutual aid networks", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HandHeart className="h-5 w-5 text-[#B31942]" />
            Mutual aid &amp; community sharing
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (networks) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!networks && !mutation.isPending ? "Find networks" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && networks && (
        <CardContent>
          {networks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Search mutualaidhub.org or your neighborhood social media groups to find local mutual aid.</p>
          ) : (
            <div className="space-y-3">
              {networks.map((n, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{n.name}</p>
                      {n.neighborhood && <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{n.neighborhood}</p>}
                    </div>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[n.type]}`}>{n.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{n.description}</p>
                  {n.offers.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-green-600 dark:text-green-400">Offers:</p>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {n.offers.map((o, oi) => <span key={oi} className="text-xs bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{o}</span>)}
                      </div>
                    </div>
                  )}
                  {n.needs.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-amber-600 dark:text-amber-400">Needs:</p>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {n.needs.map((need, ni) => <span key={ni} className="text-xs bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{need}</span>)}
                      </div>
                    </div>
                  )}
                  <p className="text-xs"><span className="font-medium">How to join:</span> <span className="text-muted-foreground">{n.howToJoin}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {n.phone && <a href={`tel:${n.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{n.phone}</a>}
                    {n.url && <a href={n.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    {n.socialMedia && <span className="text-muted-foreground">{n.socialMedia}</span>}
                  </div>
                  {i < networks.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Search mutualaidhub.org and Facebook groups for the most current local networks.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

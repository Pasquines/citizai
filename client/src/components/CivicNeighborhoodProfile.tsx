import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, MapPin, Sparkles, ExternalLink, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface NeighborhoodStat {
  label: string
  value: string
  trend?: "up" | "down" | "stable"
  context?: string
}

interface NeighborhoodProfileData {
  neighborhood: string
  city: string
  stats: NeighborhoodStat[]
  recentInvestments: string[]
  concerns: string[]
  amenities: string[]
  civicOrgs: Array<{ name: string; url?: string }>
  councilDistrict?: string
  councilMemberUrl?: string
}

interface CivicNeighborhoodProfileProps {
  location: string
  language?: string
}

const TrendIcon = ({ trend }: { trend?: "up" | "down" | "stable" }) => {
  if (trend === "up") return <TrendingUp className="h-3 w-3 text-green-500" />
  if (trend === "down") return <TrendingDown className="h-3 w-3 text-[#B31942]" />
  return <Minus className="h-3 w-3 text-muted-foreground" />
}

export default function CivicNeighborhoodProfile({ location, language = "en" }: CivicNeighborhoodProfileProps) {
  const [data, setData] = useState<NeighborhoodProfileData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/neighborhood-profile", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load neighborhood info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#B31942]" />
            Neighborhood profile
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View profile" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div>
            <p className="text-sm font-semibold">{data.neighborhood}</p>
            <p className="text-xs text-muted-foreground">{data.city}</p>
            {data.councilDistrict && <p className="text-xs text-muted-foreground">Council district: {data.councilDistrict}</p>}
          </div>

          {data.stats.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {data.stats.map((stat, i) => (
                <div key={i} className="bg-muted rounded-md p-2">
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                  <div className="flex items-center gap-1">
                    <p className="text-sm font-semibold">{stat.value}</p>
                    <TrendIcon trend={stat.trend} />
                  </div>
                  {stat.context && <p className="text-xs text-muted-foreground">{stat.context}</p>}
                </div>
              ))}
            </div>
          )}

          {data.recentInvestments.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 text-green-600 dark:text-green-400">Recent investments</p>
              <ul className="space-y-0.5">
                {data.recentInvestments.map((inv, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-green-500 shrink-0 mt-0.5">•</span>{inv}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.concerns.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 text-amber-500">Community concerns</p>
              <ul className="space-y-0.5">
                {data.concerns.map((c, i) => (
                  <li key={i} className="text-xs text-muted-foreground flex items-start gap-1">
                    <span className="text-amber-500 shrink-0 mt-0.5">•</span>{c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.amenities.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Local amenities</p>
              <div className="flex flex-wrap gap-1">
                {data.amenities.map((a, i) => (
                  <span key={i} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{a}</span>
                ))}
              </div>
            </div>
          )}

          {data.civicOrgs.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Civic organizations</p>
              <div className="flex flex-wrap gap-2 text-xs">
                {data.civicOrgs.map((org, i) => (
                  org.url
                    ? <a key={i} href={org.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />{org.name}</a>
                    : <span key={i} className="text-muted-foreground">{org.name}</span>
                ))}
              </div>
            </div>
          )}

          {data.councilMemberUrl && (
            <a href={data.councilMemberUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline pt-1 border-t">
              <ExternalLink className="h-3 w-3" />Contact my council member
            </a>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Verify data with local government and census sources.</p>
        </CardContent>
      )}
    </Card>
  )
}

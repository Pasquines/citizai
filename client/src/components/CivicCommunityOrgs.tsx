import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Building2, Sparkles, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CivicOrg {
  name: string
  type: string
  mission: string
  website?: string
  engagementLevel: "easy" | "moderate" | "active"
}

interface CivicCommunityOrgsProps {
  location: string
  interests?: string[]
  language?: string
}

const ENGAGEMENT_COLORS: Record<string, string> = {
  easy: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  moderate: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  active: "border-[#B31942] text-[#B31942]",
}

export default function CivicCommunityOrgs({ location, interests = [], language = "en" }: CivicCommunityOrgsProps) {
  const [orgs, setOrgs] = useState<CivicOrg[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/community-orgs", { location, interests, language })
      return res.json()
    },
    onSuccess: (data) => { setOrgs(data.orgs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load organizations", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-foreground" />
            Community organizations
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (orgs) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!orgs && !mutation.isPending ? "Find orgs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && orgs && (
        <CardContent>
          {orgs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No organizations found.</p>
          ) : (
            <div className="space-y-3">
              {orgs.map((o, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{o.name}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="secondary" className="text-xs">{o.type}</Badge>
                      <Badge variant="outline" className={`text-xs ${ENGAGEMENT_COLORS[o.engagementLevel]}`}>{o.engagementLevel}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{o.mission}</p>
                  {o.website && (
                    <a href={o.website} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-foreground dark:text-blue-400 flex items-center gap-1 hover:underline">
                      <ExternalLink className="h-3 w-3" />Visit website
                    </a>
                  )}
                  {i < orgs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-suggested organizations. Verify details before joining.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

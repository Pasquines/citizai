import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, DollarSign, Sparkles, ExternalLink, Calendar } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface Grant {
  name: string
  amount: string
  type: "individual" | "nonprofit" | "small-business" | "community"
  deadline: string
  eligibility: string
  description: string
  applyUrl?: string
}

interface CivicGrantFinderProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  individual: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  nonprofit: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "small-business": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  community: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicGrantFinder({ location, language = "en" }: CivicGrantFinderProps) {
  const [grants, setGrants] = useState<Grant[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/grants", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setGrants(data.grants || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load grants", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
            Local grants & funding
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (grants) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!grants && !mutation.isPending ? "Find grants" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && grants && (
        <CardContent>
          {grants.length === 0 ? (
            <p className="text-sm text-muted-foreground">No grants found. Try grants.gov for federal opportunities.</p>
          ) : (
            <div className="space-y-3">
              {grants.map((g, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{g.name}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[g.type]}`}>{g.type.replace(/-/g, " ")}</Badge>
                      <Badge variant="secondary" className="text-xs">{g.amount}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{g.description}</p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{g.eligibility}</span></p>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3 shrink-0" />Deadline: {g.deadline}
                  </div>
                  {g.applyUrl && (
                    <a href={g.applyUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Apply now
                    </a>
                  )}
                  {i < grants.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-suggested grants. Verify deadlines and eligibility with official sources.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

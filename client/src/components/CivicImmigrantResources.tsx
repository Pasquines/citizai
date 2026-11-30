import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Globe2, Sparkles, PhoneCall, ExternalLink, Heart } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ImmigrantResource {
  name: string
  type: "legal-aid" | "language" | "health" | "employment" | "housing" | "education" | "know-your-rights"
  description: string
  languages?: string[]
  free: boolean
  phone?: string
  url?: string
}

interface CivicImmigrantResourcesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "language": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "health": "border-[#B31942] text-[#B31942]",
  "employment": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "housing": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "education": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "know-your-rights": "border-[#B31942] text-[#B31942]",
}

export default function CivicImmigrantResources({ location, language = "en" }: CivicImmigrantResourcesProps) {
  const [resources, setResources] = useState<ImmigrantResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/immigrant-resources", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load immigrant resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-foreground" />
            Immigrant & newcomer resources
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (resources) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && resources && (
        <CardContent>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">No resources found. Visit uscis.gov or call 1-800-375-5283.</p>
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
                  {r.languages && r.languages.length > 0 && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Globe2 className="h-3 w-3 shrink-0" />Languages: {r.languages.join(", ")}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && (
                      <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <PhoneCall className="h-3 w-3" />{r.phone}
                      </a>
                    )}
                    {r.url && (
                      <a href={r.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Website
                      </a>
                    )}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <div className="pt-1 border-t space-y-1">
                <p className="text-xs font-medium flex items-center gap-1">
                  <Heart className="h-3 w-3 text-[#B31942]" />Know your rights
                </p>
                <p className="text-xs text-muted-foreground">You have constitutional rights regardless of immigration status. ACLU: <a href="https://www.aclu.org/know-your-rights/immigrants-rights" target="_blank" rel="noopener noreferrer" className="text-foreground dark:text-blue-400 hover:underline">aclu.org</a></p>
              </div>
              <p className="text-xs text-muted-foreground">AI-generated. Verify with official agencies or qualified immigration attorneys.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

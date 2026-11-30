import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Accessibility, Sparkles, PhoneCall, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface AccessResource {
  name: string
  type: "mobility" | "vision" | "hearing" | "developmental" | "mental-health" | "transit" | "financial"
  description: string
  eligibility: string
  phone?: string
  url?: string
}

interface CivicAccessibilityGuideProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  mobility: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  vision: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  hearing: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  developmental: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "mental-health": "border-[#B31942] text-[#B31942]",
  transit: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  financial: "border-muted-foreground text-muted-foreground",
}

export default function CivicAccessibilityGuide({ location, language = "en" }: CivicAccessibilityGuideProps) {
  const [resources, setResources] = useState<AccessResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/accessibility", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load accessibility resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Accessibility className="h-5 w-5 text-foreground" />
            Disability & accessibility services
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
            <p className="text-sm text-muted-foreground">Call 1-800-514-0301 (ADA National Network) or visit ADA.gov.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{r.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && (
                      <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <PhoneCall className="h-3 w-3" />{r.phone}
                      </a>
                    )}
                    {r.url && (
                      <a href={r.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Learn more
                      </a>
                    )}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <div className="pt-1 border-t text-xs text-muted-foreground">
                ADA hotline: <a href="tel:18005140301" className="text-foreground dark:text-blue-400 hover:underline">1-800-514-0301</a> · <a href="https://www.ada.gov" target="_blank" rel="noopener noreferrer" className="text-foreground dark:text-blue-400 hover:underline">ada.gov</a>
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

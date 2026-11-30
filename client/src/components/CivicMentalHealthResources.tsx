import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Heart, Sparkles, ExternalLink, PhoneCall } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface MHResource {
  name: string
  type: "crisis" | "therapy" | "support-group" | "community-center" | "substance" | "youth" | "peer"
  description: string
  cost: string
  phone?: string
  textLine?: string
  url?: string
  languages?: string[]
}

interface CivicMentalHealthResourcesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  crisis: "border-[#B31942] text-[#B31942]",
  therapy: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "support-group": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "community-center": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  substance: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  youth: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  peer: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicMentalHealthResources({ location, language = "en" }: CivicMentalHealthResourcesProps) {
  const [resources, setResources] = useState<MHResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/mental-health", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load mental health resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#B31942]" />
            Mental health resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find support" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          <div className="bg-[#B31942]/10 dark:bg-[#B31942]/20 rounded-md p-2 mb-3">
            <p className="text-xs font-semibold text-[#B31942] mb-0.5">Crisis lines — available 24/7</p>
            <div className="flex flex-wrap gap-3 text-xs">
              <span>988 Suicide &amp; Crisis Lifeline: <a href="tel:988" className="font-medium text-foreground dark:text-blue-400 hover:underline">988</a></span>
              <span>Crisis Text Line: <span className="font-medium">Text HOME to 741741</span></span>
            </div>
          </div>

          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 988 or text HOME to 741741 anytime for free mental health support.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  <p className="text-xs"><span className={r.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>Cost: {r.cost}</span></p>
                  {r.languages && r.languages.length > 0 && (
                    <p className="text-xs text-muted-foreground">Languages: {r.languages.join(", ")}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.textLine && <span className="text-muted-foreground">Text: {r.textLine}</span>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. If you are in crisis, call 988 immediately.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Globe2, Sparkles, ExternalLink, PhoneCall, Shield, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ImmigrationResource {
  name: string
  type: "legal-aid" | "naturalization" | "daca" | "asylum" | "know-rights" | "interpreter" | "community-org" | "official"
  description: string
  languages: string[]
  services: string[]
  cost: string
  phone?: string
  url?: string
  address?: string
  emergencyLine?: string
}

interface CivicImmigrationResourcesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "legal-aid": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  naturalization: "border-[#B31942] text-[#B31942]",
  daca: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  asylum: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "know-rights": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  interpreter: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "community-org": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  official: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicImmigrationResources({ location, language = "en" }: CivicImmigrationResourcesProps) {
  const [resources, setResources] = useState<ImmigrationResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/immigration-resources", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load immigration resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Globe2 className="h-5 w-5 text-teal-500" />
            Immigration &amp; citizenship resources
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
          <div className="bg-foreground/10 dark:bg-foreground/20 rounded-md p-2 mb-3 text-xs">
            <p className="font-semibold flex items-center gap-1"><Shield className="h-3.5 w-3.5 text-foreground dark:text-blue-400" />Know your rights</p>
            <p className="text-muted-foreground">You have the right to remain silent and to an attorney. You do not have to open your door without a judicial warrant.</p>
          </div>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your local immigration legal aid clinic or call 1-844-864-8341 (CLINIC) for immigration help.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.services.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.services.map((s, si) => <span key={si} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{s}</span>)}
                    </div>
                  )}
                  {r.languages.length > 0 && (
                    <p className="text-xs text-muted-foreground">Languages: {r.languages.join(", ")}</p>
                  )}
                  <p className="text-xs"><span className="font-medium">Cost:</span> <span className={r.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>{r.cost}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.emergencyLine && <a href={`tel:${r.emergencyLine}`} className="flex items-center gap-1 text-[#B31942] hover:underline"><AlertTriangle className="h-3 w-3" />Emergency: {r.emergencyLine}</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Immigration law changes frequently. Always consult a licensed immigration attorney.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

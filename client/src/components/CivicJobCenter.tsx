import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Briefcase, Sparkles, ExternalLink, PhoneCall, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface JobResource {
  name: string
  type: "workforce-center" | "job-training" | "apprenticeship" | "resume-help" | "unemployment" | "disability-employment" | "youth"
  description: string
  services: string[]
  eligibility: string
  address?: string
  phone?: string
  url?: string
  free?: boolean
}

interface CivicJobCenterProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "workforce-center": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "job-training": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  apprenticeship: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "resume-help": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  unemployment: "border-[#B31942] text-[#B31942]",
  "disability-employment": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  youth: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

export default function CivicJobCenter({ location, language = "en" }: CivicJobCenterProps) {
  const [resources, setResources] = useState<JobResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/jobs", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load job resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-foreground" />
            Job training & employment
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
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your local American Job Center at careeronestop.org or call 1-877-872-5627.</p>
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
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {r.services.slice(0, 4).map((s, si) => (
                      <span key={si} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{s}</span>
                    ))}
                  </div>
                  <p className="text-xs"><span className="font-medium">Who:</span> <span className="text-muted-foreground">{r.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.address && <span className="flex items-center gap-1 text-muted-foreground"><MapPin className="h-3 w-3 shrink-0" />{r.address}</span>}
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your local American Job Center for current programs.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

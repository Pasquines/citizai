import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Briefcase, Sparkles, ExternalLink, PhoneCall, DollarSign, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SBAResource {
  name: string
  type: "loan" | "grant" | "counseling" | "certification" | "contracting" | "training" | "incubator" | "microfinance"
  description: string
  maxAmount?: string
  eligibility: string
  applicationUrl?: string
  phone?: string
  localOffice?: string
  deadline?: string
  processingTime?: string
  targetAudience: string[]
}

interface CivicSBAResourcesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  loan: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  grant: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  counseling: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  certification: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  contracting: "border-[#B31942] text-[#B31942]",
  training: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  incubator: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  microfinance: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicSBAResources({ location, language = "en" }: CivicSBAResourcesProps) {
  const [resources, setResources] = useState<SBAResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/sba-resources", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load small business resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-teal-500" />
            Small business resources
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
            <p className="text-sm text-muted-foreground">Visit sba.gov or your local SCORE chapter for free small business mentoring and resources.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  {r.maxAmount && (
                    <p className="text-xs font-medium text-green-600 dark:text-green-400 flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />Up to {r.maxAmount}
                    </p>
                  )}
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{r.eligibility}</span></p>
                  {r.targetAudience.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.targetAudience.map((a, ai) => <span key={ai} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{a}</span>)}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {r.processingTime && <span>Processing: {r.processingTime}</span>}
                    {r.deadline && <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400"><CalendarDays className="h-3 w-3" />Deadline: {r.deadline}</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.applicationUrl && <a href={r.applicationUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Visit sba.gov and your local SBDC for the most current programs.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

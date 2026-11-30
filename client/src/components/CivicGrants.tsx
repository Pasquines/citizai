import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Award, Sparkles, ExternalLink, CalendarDays, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface Grant {
  name: string
  type: "individual" | "nonprofit" | "business" | "arts" | "housing" | "education" | "environment"
  description: string
  amount: string
  eligibility: string
  deadline?: string
  agency: string
  url?: string
}

interface CivicGrantsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  individual: "border-[#B31942] text-[#B31942]",
  nonprofit: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  business: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  arts: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  housing: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  education: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  environment: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicGrants({ location, language = "en" }: CivicGrantsProps) {
  const [grants, setGrants] = useState<Grant[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/grants", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setGrants(data.grants || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load grant information", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-purple-500" />
            Local grants & funding
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (grants) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!grants && !mutation.isPending ? "Find grants" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && grants && (
        <CardContent>
          {grants.length === 0 ? (
            <p className="text-sm text-muted-foreground">Search grants.gov for federal funding and check your city's website for local grants.</p>
          ) : (
            <div className="space-y-3">
              {grants.map((g, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{g.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[g.type]}`}>{g.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{g.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="flex items-center gap-1 font-medium text-green-600 dark:text-green-400">
                      <DollarSign className="h-3 w-3" />{g.amount}
                    </span>
                    {g.deadline && (
                      <span className="flex items-center gap-1 text-[#B31942]">
                        <CalendarDays className="h-3 w-3" />Due: {g.deadline}
                      </span>
                    )}
                  </div>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{g.eligibility}</span></p>
                  <p className="text-xs"><span className="font-medium">Agency:</span> <span className="text-muted-foreground">{g.agency}</span></p>
                  {g.url && (
                    <a href={g.url} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Apply / Learn more
                    </a>
                  )}
                  {i < grants.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify deadlines at grants.gov and agency websites.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

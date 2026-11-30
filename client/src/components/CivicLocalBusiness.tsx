import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Store, Sparkles, ExternalLink, Star } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LocalBizProgram {
  program: string
  type: "license" | "permit" | "incentive" | "training" | "loan" | "zoning"
  description: string
  eligibility: string
  benefit: string
  agency: string
  url?: string
}

interface CivicLocalBusinessProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  license: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  permit: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  incentive: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  training: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  loan: "border-[#B31942] text-[#B31942]",
  zoning: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicLocalBusiness({ location, language = "en" }: CivicLocalBusinessProps) {
  const [programs, setPrograms] = useState<LocalBizProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/local-business", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load business resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-amber-500" />
            Small business resources
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (programs) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Find resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No resources found. Visit sba.gov for federal small business resources.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.program}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Benefit:</span> <span className="text-muted-foreground">{p.benefit}</span></p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Star className="h-3 w-3 shrink-0" />{p.agency}
                  </p>
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer"
                      className="text-xs flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Learn more
                    </a>
                  )}
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify requirements with the issuing agency.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

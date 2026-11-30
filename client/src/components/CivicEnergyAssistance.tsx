import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Zap, Sparkles, PhoneCall, ExternalLink, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface EnergyProgram {
  name: string
  type: "liheap" | "weatherization" | "utility-discount" | "solar" | "efficiency" | "emergency"
  description: string
  eligibility: string
  benefit: string
  phone?: string
  url?: string
}

interface CivicEnergyAssistanceProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  liheap: "border-[#B31942] text-[#B31942]",
  weatherization: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "utility-discount": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  solar: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  efficiency: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  emergency: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
}

export default function CivicEnergyAssistance({ location, language = "en" }: CivicEnergyAssistanceProps) {
  const [programs, setPrograms] = useState<EnergyProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/energy-assistance", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load energy programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" />
            Energy assistance programs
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
            {!programs && !mutation.isPending ? "Find programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit energy.gov or call 1-866-674-6327 for LIHEAP assistance.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium text-green-600 dark:text-green-400">Benefit:</span> <span className="text-muted-foreground">{p.benefit}</span></p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && (
                      <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <PhoneCall className="h-3 w-3" />{p.phone}
                      </a>
                    )}
                    {p.url && (
                      <a href={p.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Apply now
                      </a>
                    )}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify eligibility and current enrollment periods with program administrators.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Leaf, Sparkles, ExternalLink, DollarSign, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface GreenInitiative {
  name: string
  type: "rebate" | "program" | "grant" | "initiative" | "ordinance" | "event"
  description: string
  benefit: string
  eligibility: string
  deadline?: string
  url?: string
  phone?: string
  savingsEstimate?: string
}

interface CivicGreenInitiativesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  rebate: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  program: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  grant: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  initiative: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  ordinance: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  event: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

export default function CivicGreenInitiatives({ location, language = "en" }: CivicGreenInitiativesProps) {
  const [initiatives, setInitiatives] = useState<GreenInitiative[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/green-initiatives", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setInitiatives(data.initiatives || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load green initiatives", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-500" />
            Local green programs
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (initiatives) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!initiatives && !mutation.isPending ? "View programs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && initiatives && (
        <CardContent>
          {initiatives.length === 0 ? (
            <p className="text-sm text-muted-foreground">Check energystar.gov and dsireusa.org for energy efficiency rebates in your state.</p>
          ) : (
            <div className="space-y-3">
              {initiatives.map((init, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{init.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[init.type]}`}>{init.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{init.description}</p>
                  <p className="text-xs text-green-600 dark:text-green-400 font-medium">{init.benefit}</p>
                  {init.savingsEstimate && (
                    <p className="text-xs flex items-center gap-1 text-muted-foreground"><DollarSign className="h-3 w-3" />Est. savings: {init.savingsEstimate}</p>
                  )}
                  <p className="text-xs text-muted-foreground"><span className="font-medium">Who qualifies:</span> {init.eligibility}</p>
                  {init.deadline && (
                    <p className="text-xs flex items-center gap-1 text-[#B31942]"><CalendarDays className="h-3 w-3" />Deadline: {init.deadline}</p>
                  )}
                  {init.url && <a href={init.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply / learn more</a>}
                  {i < initiatives.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify eligibility and deadlines directly with program administrators.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

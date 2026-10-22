import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BookOpen, Search } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"

interface PolicyExplanation {
  term: string
  plainEnglish: string
  example: string
  whyItMatters: string
}

export default function CivicPolicyExplainer() {
  const ui = useInterfaceCopy()
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<PolicyExplanation | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/policy-explain", { term: query })
      return res.json()
    },
    onSuccess: (data) => setResult(data),
    onError: () => toast({ title: ui("Could not explain term", "No se pudo explicar el término"), variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpen className="h-5 w-5 text-purple-600 dark:text-purple-400" />
          {ui("Policy term explainer", "Explicación de términos políticos")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Input
            placeholder={ui("e.g. filibuster, gerrymandering, cloture...", "Ej.: filibusterismo, manipulación de distritos, clausura del debate...")}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && query.trim()) mutation.mutate() }}
            className="text-sm"
          />
          <Button
            size="default"
            onClick={() => mutation.mutate()}
            disabled={!query.trim() || mutation.isPending}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>

        {result && (
          <div className="space-y-2 p-3 rounded-md bg-muted/40">
            <p className="text-sm font-semibold capitalize">{result.term}</p>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-0.5">{ui("Plain English", "En lenguaje sencillo")}</p>
              <p className="text-sm">{result.plainEnglish}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-0.5">{ui("Example", "Ejemplo")}</p>
              <p className="text-sm text-muted-foreground">{result.example}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-0.5">{ui("Why it matters", "Por qué importa")}</p>
              <p className="text-sm text-muted-foreground">{result.whyItMatters}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

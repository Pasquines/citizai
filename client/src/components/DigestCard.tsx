import { useState } from "react"
import { useAiOff } from "@/lib/ai-off"
import { useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Sparkles, RefreshCw, ChevronDown, ChevronUp } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"

interface DigestCardProps {
  userId?: string
  interests?: string[]
  location?: string
  language?: string
  onAddLocation?: () => void
}

function DigestCardInner({ userId, interests = [], location = "", language = "en", onAddLocation }: DigestCardProps) {
  const [content, setContent] = useState<string | null>(null)
  const [isExpanded, setIsExpanded] = useState(true)
  const [generatedAt, setGeneratedAt] = useState<string | null>(null)

  const digestMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/digest", { userId, interests, location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setContent(data.content)
      setGeneratedAt(data.generatedAt)
    },
    onMutate: () => {
      setContent(null)
      setGeneratedAt(null)
    },
  })

  const hasContent = !!content

  return (
    <Card className="mb-4 border-primary/20 bg-primary/5 dark:bg-primary/10" data-testid="card-digest">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            {language === "es" ? "Tu resumen cívico" : "Your civic digest"}
          </CardTitle>
          <div className="flex items-center gap-2">
            {hasContent && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => digestMutation.mutate()}
                disabled={digestMutation.isPending}
                className="text-xs gap-1.5 h-7"
                data-testid="button-refresh-digest"
              >
                <RefreshCw className={`h-3 w-3 ${digestMutation.isPending ? "animate-spin" : ""}`} />
                {language === "es" ? "Actualizar" : "Refresh"}
              </Button>
            )}
            {hasContent && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsExpanded(!isExpanded)}
                className="h-7 w-7"
                data-testid="button-toggle-digest"
              >
                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!location.trim() && (
          <div className="flex items-center justify-between gap-2 text-sm">
            <p>Add your location to see local resources</p>
            {onAddLocation && <Button size="sm" variant="outline" onClick={onAddLocation}>Add location</Button>}
          </div>
        )}
        {!!location.trim() && !hasContent && !digestMutation.isPending && !digestMutation.isError && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {language === "es"
                ? "Genera un resumen personalizado de las noticias cívicas más relevantes para ti esta semana."
                : "Get a personalized summary of the civic news most relevant to you this week."}
            </p>
            <Button
              size="sm"
              onClick={() => digestMutation.mutate()}
              className="self-start gap-2"
              data-testid="button-generate-digest"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {language === "es" ? "Generar resumen" : "Generate digest"}
            </Button>
          </div>
        )}

        {digestMutation.isPending && (
          <div className="space-y-2" data-testid="digest-loading">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        )}

        {digestMutation.isError && (
          <div className="space-y-2">
            <p className="text-sm text-destructive">
              {language === "es" ? "No se pudo generar el resumen." : "Could not generate digest. Please try again."}
            </p>
            <Button size="sm" variant="outline" onClick={() => digestMutation.mutate()} className="gap-2">
              <RefreshCw className="h-3 w-3" />
              {language === "es" ? "Reintentar" : "Try again"}
            </Button>
          </div>
        )}

        {hasContent && isExpanded && (
          <div data-testid="digest-content">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
            {generatedAt && (
              <p className="text-xs text-muted-foreground mt-3">
                {language === "es" ? "Generado" : "Generated"}{" "}
                {new Date(generatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// Hidden when the reader chose No AI (Settings → AI buttons).
export default function DigestCard(props: DigestCardProps) {
  return useAiOff() ? null : <DigestCardInner {...props} />
}

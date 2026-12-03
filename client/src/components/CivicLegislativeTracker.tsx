import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { BarChart2, ExternalLink, ShieldCheck, RotateCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"
import BillActions from "@/components/BillActions"
import { jurisdictionFromChamber } from "@shared/legislature-actions"

interface LegislativeUpdate {
  chamber: string
  topic: string
  status: string
  impact: string
  urgency: "low"
  sourceUrl: string
  fetchedAt: string
  sourceUpdatedAt: string | null
}

interface UpdatesResponse {
  updates: LegislativeUpdate[]
  availability: "available" | "unavailable"
  message?: string
}

interface CivicLegislativeTrackerProps {
  location: string
  interests: string[]
  language?: string
}

function formatDate(value: string | null | undefined, language: string) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(language === "es" ? "es-ES" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

export default function CivicLegislativeTracker({ location, interests, language = "en" }: CivicLegislativeTrackerProps) {
  const ui = useInterfaceCopy(language)
  const [expanded, setExpanded] = useState(false)
  const [result, setResult] = useState<UpdatesResponse | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/legislative-updates", { location, interests, language })
      const data = await res.json() as UpdatesResponse
      if (!Array.isArray(data.updates) || !["available", "unavailable"].includes(data.availability)) {
        throw new Error("Invalid official legislative update response")
      }
      return data
    },
    onSuccess: (data) => {
      setResult(data)
      setExpanded(true)
    },
    onError: () => {
      toast({ title: ui("Could not load official legislative updates", "No se pudieron cargar las novedades legislativas oficiales"), variant: "destructive" })
    },
  })

  const load = () => mutation.mutate()

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-primary" />
            {ui("Legislative updates", "Novedades legislativas")}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (result) { setExpanded(v => !v); return }
              load()
            }}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? <RotateCw className="h-4 w-4 animate-spin mr-1" /> : <ShieldCheck className="h-4 w-4 mr-1" />}
            {!result && !mutation.isPending
              ? ui("Check official updates", "Consultar novedades oficiales")
              : expanded ? ui("Hide", "Ocultar") : ui("Show", "Mostrar")}
          </Button>
        </CardTitle>
      </CardHeader>

      {mutation.isPending && (
        <CardContent aria-live="polite">
          <div className="space-y-3 animate-pulse">
            <div className="h-3 w-2/5 rounded bg-muted" />
            <div className="h-3 w-full rounded bg-muted" />
            <div className="h-3 w-4/5 rounded bg-muted" />
          </div>
        </CardContent>
      )}
      {mutation.isError && (
        <CardContent>
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
            <span>{ui("Official update data could not be reached.", "No se pudo acceder a los datos oficiales.")}</span>
            <Button variant="outline" size="sm" onClick={load}>{ui("Retry", "Reintentar")}</Button>
          </div>
        </CardContent>
      )}

      {expanded && result && (
        <CardContent>
          {result.availability === "unavailable" ? (
            <div role="status" className="rounded-md border bg-muted/40 p-3">
              <p className="text-sm font-medium">{ui("Official updates are unavailable", "Las novedades oficiales no están disponibles")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {ui(result.message || "Please try again when the official source is available.", "Inténtalo de nuevo cuando la fuente oficial esté disponible.")}
              </p>
            </div>
          ) : result.updates.length === 0 ? (
            <p className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
              {ui("No updates were returned by the official source for this request.", "La fuente oficial no devolvió novedades para esta consulta.")}
            </p>
          ) : (
            <div className="space-y-4">
              {result.updates.map((update, i) => (
                <div key={`${update.sourceUrl}-${i}`} className="space-y-2">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="font-medium text-sm flex-1">{update.topic}</p>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary" className="text-xs">{update.chamber}</Badge>
                      {update.status && update.status !== "Unknown" && <Badge variant="outline" className="text-xs whitespace-normal">{update.status}</Badge>}
                    </div>
                  </div>
                  {update.impact && <p className="text-sm text-muted-foreground">{update.impact}</p>}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <a
                      href={update.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                      aria-label={ui(`Open official source for ${update.topic}`, `Abrir la fuente oficial de ${update.topic}`)}
                    >
                      {ui("Official source", "Fuente oficial")} <ExternalLink className="h-3 w-3" />
                    </a>
                    {update.fetchedAt && <span>{ui("Retrieved:", "Consultado:")} {formatDate(update.fetchedAt, language)}</span>}
                    {update.sourceUpdatedAt && <span>{ui("Source updated:", "Fuente actualizada:")} {update.sourceUpdatedAt}</span>}
                  </div>
                  <BillActions jurisdiction={jurisdictionFromChamber(update.chamber)} label={update.topic} url={update.sourceUrl} language={language} />
                  {i < result.updates.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

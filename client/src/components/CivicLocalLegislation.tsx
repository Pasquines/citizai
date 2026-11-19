import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { RotateCw, ScrollText, ShieldCheck, ExternalLink } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"

interface LocalBill {
  title?: string
  billNumber?: string
  status?: string | null
  summary?: string | null
  introduced?: string | null
  introducedDate?: string | null
  sponsor?: string | null
  url?: string
  sourceUrl: string
  fetchedAt: string
  sourceUpdatedAt: string | null
}

interface LocalLegislationResponse {
  bills: LocalBill[]
  availability: "available" | "unavailable"
  message?: string
}

interface CivicLocalLegislationProps {
  location: string
  language?: string
}

function formatDate(value: string | null | undefined, language: string) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(language === "es" ? "es-ES" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

export default function CivicLocalLegislation({ location, language = "en" }: CivicLocalLegislationProps) {
  const ui = useInterfaceCopy(language)
  const [result, setResult] = useState<LocalLegislationResponse | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/local-legislation", { location, language })
      const data = await res.json() as LocalLegislationResponse
      if (!Array.isArray(data.bills) || !["available", "unavailable"].includes(data.availability)) {
        throw new Error("Invalid official local legislation response")
      }
      return data
    },
    onSuccess: (data) => { setResult(data); setExpanded(true) },
    onError: () => toast({ title: ui("Could not load official local legislation", "No se pudo cargar la legislación local oficial"), variant: "destructive" }),
  })

  const load = () => mutation.mutate()

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-primary" />
            {ui("Local legislation", "Legislación local")}
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (result) { setExpanded(v => !v); return }; load() }}>
            {mutation.isPending ? <RotateCw className="h-4 w-4 animate-spin mr-1" /> : <ShieldCheck className="h-4 w-4 mr-1" />}
            {!result && !mutation.isPending ? ui("Check official records", "Consultar registros oficiales") : expanded ? ui("Hide", "Ocultar") : ui("Show", "Mostrar")}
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
            <span>{ui("Official legislation records could not be reached.", "No se pudo acceder a los registros legislativos oficiales.")}</span>
            <Button variant="outline" size="sm" onClick={load}>{ui("Retry", "Reintentar")}</Button>
          </div>
        </CardContent>
      )}

      {expanded && result && (
        <CardContent>
          {result.availability === "unavailable" ? (
            <div role="status" className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3">
              <p className="text-sm font-medium">{ui("Official local records are unavailable", "Los registros locales oficiales no están disponibles")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {ui(result.message || "Please try again when the official source is available.", "Inténtalo de nuevo cuando la fuente oficial esté disponible.")}
              </p>
            </div>
          ) : result.bills.length === 0 ? (
            <p className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
              {ui("No records were returned by the official source for this request.", "La fuente oficial no devolvió registros para esta consulta.")}
            </p>
          ) : (
            <div className="space-y-4">
              {result.bills.map((bill, i) => (
                <div key={`${bill.billNumber || bill.title || "record"}-${i}`} className="space-y-2">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      {bill.title && <p className="text-sm font-medium">{bill.title}</p>}
                      {bill.billNumber && <p className="font-mono text-xs text-muted-foreground">{bill.billNumber}</p>}
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 text-xs ${
                      bill.status && bill.status !== "Unknown"
                        ? "border-primary/25 bg-primary/5 text-primary"
                        : "border-muted-foreground/40 bg-muted text-muted-foreground"
                    }`}>
                      {bill.status && bill.status !== "Unknown" ? bill.status : ui("Unknown", "Desconocido")}
                    </span>
                  </div>
                  {bill.summary && <p className="text-sm text-muted-foreground leading-relaxed">{bill.summary}</p>}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {bill.sponsor && <span>{ui("Sponsor:", "Patrocinador:")} {bill.sponsor}</span>}
                    {(bill.introduced || bill.introducedDate) && <span>{ui("Introduced:", "Presentado:")} {bill.introduced || bill.introducedDate}</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2 text-xs text-muted-foreground">
                    {bill.sourceUrl && (
                      <a href={bill.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                        {ui("Official source", "Fuente oficial")} <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {bill.fetchedAt && <span>{ui("Retrieved:", "Consultado:")} {formatDate(bill.fetchedAt, language)}</span>}
                    {bill.sourceUpdatedAt && <span>{ui("Source updated:", "Fuente actualizada:")} {bill.sourceUpdatedAt}</span>}
                  </div>
                  {i < result.bills.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

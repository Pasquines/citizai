import { useState, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, ExternalLink, FileText, AlertCircle } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { billSearchResponseSchema } from "@/lib/aiResponse"
import { useInterfaceCopy } from "@/lib/interface-language"

interface Bill {
  billNumber: string
  title: string
  status: string
  sponsor: string
  summary: string
  introduced: string
  lastAction: string
  url: string
  relevance: string
}

interface BillSearchModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: { city: string; state: string }
}

const QUICK_SEARCHES = [
  "healthcare reform",
  "climate change",
  "immigration",
  "education funding",
  "infrastructure",
  "housing affordability",
  "minimum wage",
  "veterans benefits",
]

const QUICK_SEARCHES_ES = [
  "reforma sanitaria", "cambio climático", "inmigración", "financiación educativa",
  "infraestructura", "vivienda asequible", "salario mínimo", "beneficios para veteranos",
]

const statusColors: Record<string, string> = {
  "Introduced": "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  "In Committee": "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  "Passed House": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  "Passed Senate": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  "Signed into Law": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  "Vetoed": "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  "Failed": "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
}

export default function BillSearchModal({ isOpen, onClose, userLocation }: BillSearchModalProps) {
  const ui = useInterfaceCopy()
  const [query, setQuery] = useState("")
  const [bills, setBills] = useState<Bill[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [hasSearched, setHasSearched] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const search = async (q: string) => {
    if (!q.trim()) return
    setQuery(q)
    setIsLoading(true)
    setError("")
    setHasSearched(true)
    setBills([])

    try {
      const res = await apiRequest("POST", "/api/bills/search", { query: q, state: userLocation?.state })
      const parsed = billSearchResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete bill search response")
      setBills(parsed.data.bills)
    } catch {
      setError("Could not complete search. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") search(query)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent closeLabel={ui("Close", "Cerrar")} className="max-w-2xl max-h-[85vh] overflow-y-auto" data-testid="modal-bill-search">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {ui("Search legislation", "Buscar legislación")}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              placeholder={ui("Search bills, topics, or keywords…", "Buscar proyectos de ley, temas o palabras clave…")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              data-testid="input-bill-search"
              className="flex-1"
            />
            <Button onClick={() => search(query)} disabled={isLoading || !query.trim()} data-testid="button-bill-search">
              <Search className="h-4 w-4 mr-2" />
              {ui("Search", "Buscar")}
            </Button>
          </div>

          {!hasSearched && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{ui("Quick searches:", "Búsquedas rápidas:")}</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SEARCHES.map((qs, index) => (
                  <button
                    key={qs}
                    onClick={() => search(qs)}
                    className="px-3 py-1.5 text-xs rounded-full border bg-background hover-elevate capitalize"
                    data-testid={`quick-search-${qs.replace(/\s/g, "-")}`}
                  >
                    {ui(qs, QUICK_SEARCHES_ES[index])}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground pt-1">
                {ui("Results are AI-generated summaries of recent and notable US federal legislation. For the most current status, follow the link to Congress.gov.", "Los resultados son resúmenes generados por IA de legislación federal estadounidense reciente y destacada. Consulta su estado actual en Congress.gov.")}
              </p>
            </div>
          )}

          {isLoading && (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="pt-4 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-5/6" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {error && (
            <div role="alert" className="flex items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {ui(error, "No se pudo completar la búsqueda. Inténtalo de nuevo.")}
              <Button variant="outline" size="sm" onClick={() => search(query)} data-testid="button-bill-search-retry">
                {ui("Try again", "Intentar de nuevo")}
              </Button>
            </div>
          )}

          {hasSearched && !isLoading && !error && bills.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p>{ui(`No bills found for "${query}". Try different keywords.`, `No se encontraron proyectos de ley para «${query}». Prueba con otras palabras clave.`)}</p>
            </div>
          )}

          {bills.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">
                {ui(`Showing ${bills.length} result${bills.length !== 1 ? "s" : ""} for "${query}"`, `${bills.length} resultado${bills.length !== 1 ? "s" : ""} para «${query}»`)}
              </p>
              {bills.map((bill, i) => (
                <Card key={i} data-testid={`bill-result-${i}`}>
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-primary">{bill.billNumber}</span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            statusColors[bill.status] || "bg-muted text-muted-foreground"
                          }`}
                        >
                          {bill.status}
                        </span>
                      </div>
                      <a
                        href={bill.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground transition-colors"
                        data-testid={`bill-link-${i}`}
                      >
                        Congress.gov
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <p className="font-medium text-sm leading-snug">{bill.title}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{bill.summary}</p>

                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {bill.sponsor && <span>{ui("Sponsor:", "Proponente:")} {bill.sponsor}</span>}
                      {bill.introduced && <span>{ui("Introduced:", "Presentado:")} {bill.introduced}</span>}
                    </div>

                    {bill.lastAction && (
                      <div className="text-xs bg-muted/50 rounded px-2 py-1.5">
                        <span className="font-medium">{ui("Latest action:", "Última actuación:")}</span> {bill.lastAction}
                      </div>
                    )}

                    {bill.relevance && (
                      <Badge variant="outline" className="text-xs">
                        {bill.relevance}
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              ))}

              <p className="text-xs text-muted-foreground text-center pt-2">
                {ui("AI-generated summaries — verify current status on Congress.gov", "Resúmenes generados por IA: verifica el estado actual en Congress.gov")}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

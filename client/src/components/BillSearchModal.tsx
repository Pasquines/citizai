import { useState, useRef } from "react"
import { TopicBadges } from "./TopicBadges"
import type { KeyboardEvent } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, ExternalLink, FileText, AlertCircle, ShieldCheck } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { useInterfaceCopy } from "@/lib/interface-language"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RecordSearchPanel } from "@/components/RecordSearchPanel"
import BillActions from "@/components/BillActions"

interface Bill {
  billNumber: string
  title: string
  status: string
  sponsor: string | null
  summary: string
  introduced: string | null
  lastAction: string | null
  url: string
  sourceUrl: string
  fetchedAt: string
  sourceUpdatedAt: string | null
}

interface SearchResponse {
  bills: Bill[]
  availability: "available" | "unavailable"
  message?: string
  coverage?: string
  sourceUrl?: string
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

const JURISDICTIONS = [
  ["us", "United States", "Estados Unidos"],
  ["dc", "District of Columbia", "Distrito de Columbia"],
  ["pr", "Puerto Rico", "Puerto Rico"],
  ["vi", "U.S. Virgin Islands", "Islas Vírgenes de EE. UU."],
  ["gu", "Guam", "Guam"],
  ["mp", "Northern Mariana Islands", "Islas Marianas del Norte"],
  ["as", "American Samoa", "Samoa Americana"],
  ["md", "Maryland", "Maryland"],
  ["va", "Virginia", "Virginia"],
] as const
const DELEGATE_REGIONS = [
  ["DC", "District of Columbia", "Distrito de Columbia"],
  ["PR", "Puerto Rico", "Puerto Rico"],
  ["GU", "Guam", "Guam"],
  ["VI", "U.S. Virgin Islands", "Islas Vírgenes de EE. UU."],
  ["MP", "Northern Mariana Islands", "Islas Marianas del Norte"],
  ["AS", "American Samoa", "Samoa Americana"],
] as const

function formatDate(value: string | null | undefined, language: string) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(language === "es" ? "es-ES" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

export default function BillSearchModal({ isOpen, onClose, userLocation }: BillSearchModalProps) {
  const ui = useInterfaceCopy()
  const [query, setQuery] = useState("")
  const [bills, setBills] = useState<Bill[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [hasSearched, setHasSearched] = useState(false)
  const [availability, setAvailability] = useState<"available" | "unavailable" | null>(null)
  const [message, setMessage] = useState("")
  const [coverage, setCoverage] = useState("")
  const [jurisdiction, setJurisdiction] = useState("us")
  // The legislature the shown results came from, so actions stay right if the picker changes.
  const [searchedJurisdiction, setSearchedJurisdiction] = useState("us")
  const [sponsorRegion, setSponsorRegion] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const search = async (q: string) => {
    if (!q.trim()) return
    setQuery(q)
    setIsLoading(true)
    setError("")
    setHasSearched(true)
    setBills([])
    setAvailability(null)
    setMessage("")
    setCoverage("")

    try {
      const res = await apiRequest("POST", "/api/bills/search", {
        query: q,
        jurisdiction,
        sponsorRegion,
        state: userLocation?.state,
      })
      const data = await res.json() as SearchResponse
      if (!Array.isArray(data.bills) || !["available", "unavailable"].includes(data.availability)) {
        throw new Error("Incomplete official-data search response")
      }
      setBills(data.bills)
      setSearchedJurisdiction(jurisdiction)
      setAvailability(data.availability)
      setMessage(data.message || "")
      setCoverage(data.coverage || "")
    } catch {
      setError("Could not complete search. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") search(query)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent closeLabel={ui("Close", "Cerrar")} className="max-w-2xl max-h-[85vh] overflow-y-auto" data-testid="modal-bill-search">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {ui("Search laws & cases", "Buscar leyes y casos")}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="bills" className="space-y-4">
          <TabsList className="grid h-auto w-full grid-cols-3">
            <TabsTrigger value="bills" data-testid="tab-records-bills">{ui("Bills", "Proyectos de ley")}</TabsTrigger>
            <TabsTrigger value="rules" data-testid="tab-records-rules">{ui("Federal rules", "Reglas federales")}</TabsTrigger>
            <TabsTrigger value="cases" data-testid="tab-records-cases">{ui("Court cases", "Casos judiciales")}</TabsTrigger>
          </TabsList>
          <TabsContent value="rules"><RecordSearchPanel kind="rules" /></TabsContent>
          <TabsContent value="cases"><RecordSearchPanel kind="cases" /></TabsContent>
        <TabsContent value="bills" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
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

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
              <span>{ui("Legislative jurisdiction", "Jurisdicción legislativa")}</span>
              <select
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={ui("Legislative jurisdiction", "Jurisdicción legislativa")}
                data-testid="select-bill-jurisdiction"
              >
                {JURISDICTIONS.map(([value, english, spanish]) => <option key={value} value={value}>{ui(english, spanish)}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
              <span>{ui("Federal delegate sponsor filter", "Filtro de delegación federal por patrocinador")}</span>
              <select
                value={sponsorRegion}
                onChange={(e) => setSponsorRegion(e.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={ui("Federal delegate sponsor filter", "Filtro de delegación federal por patrocinador")}
                data-testid="select-bill-sponsor-region"
              >
                <option value="">{ui("All delegate regions", "Todas las delegaciones")}</option>
                {DELEGATE_REGIONS.map(([value, english, spanish]) => <option key={value} value={value}>{ui(english, spanish)}</option>)}
              </select>
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            {ui(
              "Delegate-sponsored bills are federal legislation sponsored by territorial or district delegates; they are distinct from legislation passed by local legislatures.",
              "Los proyectos patrocinados por delegados son legislación federal presentada por delegados territoriales o del distrito; son distintos de las leyes aprobadas por legislaturas locales.",
            )}
          </p>

          {!hasSearched && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{ui("Quick searches:", "Búsquedas rápidas:")}</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SEARCHES.map((qs, index) => (
                  <button
                    key={qs}
                    onClick={() => search(qs)}
                    className="px-3 py-1.5 text-xs rounded-md border bg-background hover-elevate capitalize"
                    data-testid={`quick-search-${qs.replace(/\s/g, "-")}`}
                  >
                    {ui(qs, QUICK_SEARCHES_ES[index])}
                  </button>
                ))}
              </div>
              <p className="flex items-start gap-2 text-xs text-muted-foreground pt-1">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                {ui("Bill details and summaries come from official records. Source links and retrieval dates are shown with each result.", "Los datos y resúmenes provienen de registros oficiales. Cada resultado incluye enlaces a la fuente y fechas de consulta.")}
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

          {hasSearched && !isLoading && !error && (coverage || (availability === "available" && message)) && (
            <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground" role="note">
              {availability === "available"
                ? ui(coverage || message, "La cobertura del índice oficial puede ser parcial.")
                : ui(coverage, "La cobertura del índice oficial puede ser parcial.")}
            </div>
          )}

          {hasSearched && !isLoading && !error && availability === "unavailable" && (
            <div role="status" className="rounded-md border bg-muted/40 p-4">
              <p className="font-medium text-sm">{ui("Official records are currently unavailable", "Los registros oficiales no están disponibles por el momento")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {ui(message || "Please try again when the official source is available.", "Inténtalo de nuevo cuando la fuente oficial esté disponible.")}
              </p>
            </div>
          )}

          {hasSearched && !isLoading && !error && availability === "available" && bills.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p>{ui(`No matching records were returned for "${query}". Try different keywords.`, `No se devolvieron registros coincidentes para «${query}». Prueba con otras palabras clave.`)}</p>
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
                        {/* Some official indexes don't give a status; show none rather than "Unknown". */}
                        {bill.status && bill.status !== "Unknown" && (
                          <span className="text-xs px-2 py-0.5 rounded-md border font-medium border-primary/25 bg-primary/5 text-primary">
                            {bill.status}
                          </span>
                        )}
                      </div>
                      {(() => {
                        const source = bill.sourceUrl || bill.url
                        return source ? (
                      <a
                        href={source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground transition-colors"
                        data-testid={`bill-link-${i}`}
                        aria-label={ui(`Open official bill source for ${bill.billNumber}`, `Abrir fuente oficial del proyecto ${bill.billNumber}`)}
                      >
                        {ui("Official source", "Fuente oficial")}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                        ) : null
                      })()}
                    </div>

                    <p className="font-medium text-sm leading-snug">{bill.title}</p>
                    <TopicBadges title={bill.title} summary={bill.summary} />
                    {bill.summary && <p className="text-sm text-muted-foreground leading-relaxed">{bill.summary}</p>}

                    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                      {bill.sponsor && <span>{ui("Sponsor:", "Patrocinador:")} {bill.sponsor}</span>}
                      {bill.introduced && <span>{ui("Introduced:", "Presentado:")} {bill.introduced}</span>}
                    </div>

                    {bill.lastAction && (
                      <div className="text-xs bg-muted/50 rounded px-2 py-1.5">
                        <span className="font-medium">{ui("Latest official action:", "Última actuación oficial:")}</span> {bill.lastAction}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-2 text-xs text-muted-foreground">
                      {bill.fetchedAt && <span>{ui("Retrieved:", "Consultado:")} {formatDate(bill.fetchedAt, ui("en", "es"))}</span>}
                      {bill.sourceUpdatedAt && <span>{ui("Source updated:", "Fuente actualizada:")} {bill.sourceUpdatedAt}</span>}
                    </div>
                    <BillActions jurisdiction={searchedJurisdiction} label={`${bill.billNumber}: ${bill.title}`} url={bill.sourceUrl || bill.url} />
                  </CardContent>
                </Card>
              ))}

            </div>
          )}
        </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

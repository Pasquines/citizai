import { useState, type KeyboardEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Search, ExternalLink, AlertCircle, MessageSquareText } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { useInterfaceCopy } from "@/lib/interface-language"
import { TopicBadges } from "./TopicBadges"

interface PublicRecord {
  id: string
  title: string
  kind: string
  summary: string | null
  date: string | null
  issuer: string | null
  commentsCloseOn: string | null
  reference: string | null
  url: string
}

interface RecordSearch {
  records: PublicRecord[]
  availability: "available" | "unavailable"
  message?: string
  sourceUrl: string
}

const COURTS: Array<[string, string, string]> = [
  ["all", "All courts", "Todos los tribunales"],
  ["scotus", "US Supreme Court", "Tribunal Supremo de EE. UU."],
  ["pr", "Federal courts: Puerto Rico", "Tribunales federales: Puerto Rico"],
  ["vi", "Federal courts: US Virgin Islands", "Tribunales federales: Islas Vírgenes"],
  ["gu", "Federal courts: Guam", "Tribunales federales: Guam"],
  ["mp", "Federal courts: Northern Mariana Islands", "Tribunales federales: Islas Marianas del Norte"],
  ["dc", "Federal courts: DC", "Tribunales federales: DC"],
  ["md", "Federal courts: Maryland", "Tribunales federales: Maryland"],
  ["va", "Federal courts: Virginia", "Tribunales federales: Virginia"],
]

const selectClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

/** Searches the Federal Register ("rules") or court opinions ("cases"). */
export function RecordSearchPanel({ kind, language }: { kind: "rules" | "cases"; language?: string }) {
  const ui = useInterfaceCopy(language)
  const [query, setQuery] = useState("")
  const [openForComment, setOpenForComment] = useState(false)
  const [court, setCourt] = useState("all")
  const [result, setResult] = useState<RecordSearch | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const locale = ui("en-US", "es-US")
  const formatDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00Z`).toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })

  const search = async (text = query) => {
    if (text.trim().length < 2) return
    setLoading(true); setFailed(false); setResult(null)
    try {
      const res = await apiRequest("POST", kind === "rules" ? "/api/records/federal-register" : "/api/records/court-cases",
        kind === "rules" ? { query: text.trim(), openForComment } : { query: text.trim(), court })
      setResult(await res.json())
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") search() }
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder={kind === "rules"
            ? ui("Search rules, notices, executive orders…", "Buscar reglas, avisos, órdenes ejecutivas…")
            : ui("Search court opinions by topic or case name…", "Buscar opiniones judiciales por tema o caso…")}
          aria-label={kind === "rules" ? ui("Search the Federal Register", "Buscar en el Federal Register") : ui("Search court cases", "Buscar casos judiciales")}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={onKey}
          className="flex-1"
        />
        <Button onClick={() => search()} disabled={loading || query.trim().length < 2}>
          <Search className="h-4 w-4 mr-2" />
          {ui("Search", "Buscar")}
        </Button>
      </div>

      {kind === "rules" ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[#0A3161]" checked={openForComment} onChange={e => setOpenForComment(e.target.checked)} />
          {ui("Only documents open for public comment", "Solo documentos abiertos a comentarios del público")}
        </label>
      ) : (
        <label className="block space-y-1.5 text-xs font-medium text-muted-foreground sm:max-w-xs">
          <span>{ui("Court", "Tribunal")}</span>
          <select value={court} onChange={e => setCourt(e.target.value)} className={selectClass}>
            {COURTS.map(([value, en, es]) => <option key={value} value={value}>{ui(en, es)}</option>)}
          </select>
        </label>
      )}

      <p className="text-xs text-muted-foreground">
        {kind === "rules"
          ? ui("From the Federal Register, the daily journal of federal rules, proposed rules, notices and presidential documents.", "Del Federal Register, el diario oficial de reglas, propuestas de reglas, avisos y documentos presidenciales federales.")
          : ui("Court opinions from CourtListener, a free legal research database run by the nonprofit Free Law Project.", "Opiniones judiciales de CourtListener, una base de datos jurídica gratuita de la organización sin fines de lucro Free Law Project.")}
      </p>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Card key={i}><CardContent className="pt-4 space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-full" /></CardContent></Card>
          ))}
        </div>
      )}

      {failed && (
        <div role="alert" className="flex items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {ui("Could not complete search. Please try again.", "No se pudo completar la búsqueda. Inténtalo de nuevo.")}
        </div>
      )}

      {result?.availability === "unavailable" && (
        <div role="status" className="rounded-md border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
          <p className="font-medium">{ui("This source is unavailable right now", "Esta fuente no está disponible por el momento")}</p>
          {result.message && <p className="mt-1 text-muted-foreground">{result.message}</p>}
        </div>
      )}

      {result?.availability === "available" && result.records.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">{ui(`No results for "${query}".`, `No hay resultados para «${query}».`)}</p>
      )}

      {result && result.records.length > 0 && (
        <ul className="space-y-3">
          {result.records.map(record => {
            const commentOpen = record.commentsCloseOn && record.commentsCloseOn >= today
            return (
              <li key={record.id}>
                <Card>
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md border border-primary/25 bg-primary/5 px-2 py-0.5 font-medium text-primary">{record.kind}</span>
                      {record.date && <span className="text-muted-foreground">{formatDate(record.date)}</span>}
                      {record.reference && <span className="font-mono text-muted-foreground">{record.reference}</span>}
                    </div>
                    <a href={record.url} target="_blank" rel="noopener noreferrer" className="citizai-wipe-link block font-medium text-sm leading-snug">
                      {record.title}
                      <ExternalLink className="ml-1 inline h-3 w-3 align-baseline" aria-hidden="true" />
                    </a>
                    {record.issuer && <p className="text-xs text-muted-foreground">{record.issuer}</p>}
                    <TopicBadges title={record.title} summary={record.summary} />
                    {record.summary && <p className="text-sm text-muted-foreground leading-relaxed">{record.summary}</p>}
                    {commentOpen && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-[#0A3161] dark:text-[#8fb0e0]">
                        <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                        {ui(`Open for comment until ${formatDate(record.commentsCloseOn!)}`, `Abierto a comentarios hasta el ${formatDate(record.commentsCloseOn!)}`)}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

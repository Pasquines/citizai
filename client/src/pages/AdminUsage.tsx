import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { BarChart3, ExternalLink, ShieldCheck } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getQueryFn } from "@/lib/queryClient"
import RealtimeUsage from "@/components/RealtimeUsage"

type Usage = {
  generatedAt: string
  days: number
  readers: { total: number; onboarded: number; newLast7Days: number; newLast30Days: number }
  signup?: Record<string, number>
  aiToday?: { day: string; requests: number; estimatedUsd: number; budgetUsd: number; requestLimit: number; stopped: boolean } | null
  places: Record<string, number>
  languages: Record<string, number>
  aiChoice: Record<string, number>
  feedOrder: Record<string, number>
  saved: Record<string, number>
  content: { articles: number; articlesLastDay: number }
  legislation: Array<{ jurisdiction: string; bills: number; lastSuccess: string | null; error: string | null }>
  aiOutputs: Array<{ scope: string; outputs: number }>
  daily: Array<{ day: string; event: string; count: number }>
}

const SAVED_LABELS: Record<string, string> = {
  articlesSaved: "Stories saved", ownNewsSources: "News sources readers added", positions: "Positions saved",
  issueReports: "Issues logged", calendarEventsAdded: "Calendar dates readers added", sourceSuggestions: "Sources suggested",
}
const LANGUAGE_LABELS: Record<string, string> = { en: "English", es: "Spanish", sm: "Samoan", ch: "Chamorro" }
const AI_LABELS: Record<string, string> = { citizai: "Citizai's AI", chatgpt: "ChatGPT", claude: "Claude", perplexity: "Perplexity", none: "No AI" }
const PLACE_CODES: Record<string, string> = { pr: "Puerto Rico", vi: "US Virgin Islands", gu: "Guam", mp: "Northern Mariana Islands", as: "American Samoa", md: "Maryland", va: "Virginia", us: "United States" }

const fmt = (n: number) => n.toLocaleString("en-US")
const dateTime = (iso: string | null) => iso ? new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Never"

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border bg-card p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{fmt(value)}</p>
    </div>
  )
}

function CountTable({ title, rows, labels = {} }: { title: string; rows: Record<string, number>; labels?: Record<string, string> }) {
  const entries = Object.entries(rows).sort((a, b) => b[1] - a[1])
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent>
        {entries.length === 0 ? <p className="text-sm text-muted-foreground">None yet.</p> : (
          <table className="w-full text-sm">
            <tbody>
              {entries.map(([key, value]) => (
                <tr key={key} className="border-b last:border-0">
                  <td className="py-1.5 pr-3">{labels[key] ?? key}</td>
                  <td className="py-1.5 text-right tabular-nums">{fmt(value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  )
}

/** Totals for the Citizai team. Nothing here identifies a reader. */
const SIGNUP_STEPS: Array<[string, string]> = [
  ["accounts", "Created an account"], ["finishedOnboarding", "Finished sign-up"], ["setAPlace", "Set a place"],
  ["addedStreetAddress", "Added a street address"], ["addedOccupation", "Added an occupation"], ["addedParty", "Added a party"], ["addedVoterStatus", "Added voter status"],
]

/** Sign-up completion, step by step, as totals and a share of all accounts. Never who. */
function SignupTable({ rows }: { rows: Record<string, number> }) {
  const accounts = rows.accounts ?? 0
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Sign-up completion</CardTitle>
        <p className="text-xs text-muted-foreground">Accounts that reached each step. Totals only; values like party aren't read.</p>
      </CardHeader>
      <CardContent>
        <table className="w-full text-sm" data-testid="table-signup">
          <tbody>
            {SIGNUP_STEPS.map(([key, label]) => (
              <tr key={key} className="border-b last:border-0">
                <td className="py-1.5 pr-3">{label}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{fmt(rows[key] ?? 0)}</td>
                <td className="py-1.5 text-right tabular-nums text-muted-foreground">{accounts && key !== "accounts" ? `${Math.round(((rows[key] ?? 0) / accounts) * 100)}%` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

const EXPLORE = "Explore: "

function FeatureTable({ title, note, events, week, period, days, label = event => event }: {
  title: string; note: string; events: string[]; week: Record<string, number>; period: Record<string, number>; days: number; label?: (event: string) => string
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="text-xs text-muted-foreground">{note}</p>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? <p className="text-sm text-muted-foreground">No use recorded yet in this period.</p> : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-1.5 pr-3 font-medium">{title.startsWith("Explore") ? "Tool" : "Feature"}</th>
                <th className="py-1.5 pr-3 text-right font-medium">Last 7 days</th>
                <th className="py-1.5 text-right font-medium">Last {days} days</th>
              </tr>
            </thead>
            <tbody>
              {events.map(event => (
                <tr key={event} className="border-b last:border-0">
                  <td className="py-1.5 pr-3">{label(event)}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{fmt(week[event] ?? 0)}</td>
                  <td className="py-1.5 text-right tabular-nums">{fmt(period[event])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  )
}

export default function AdminUsage() {
  const [days, setDays] = useState(30)
  const { data, isLoading, error } = useQuery<Usage | null>({
    queryKey: [`/api/admin/usage?days=${days}`],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
  })

  if (error && /^403/.test((error as Error).message)) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-sm text-muted-foreground">This page is for the Citizai team.</p>
      </main>
    )
  }

  const recent = (n: number) => {
    const cutoff = new Date(Date.now() - n * 86400000).toISOString().slice(0, 10)
    const totals: Record<string, number> = {}
    for (const row of data?.daily ?? []) if (row.day > cutoff) totals[row.event] = (totals[row.event] ?? 0) + row.count
    return totals
  }
  const week = recent(7)
  const period = recent(days)
  const features = Object.keys(period).sort((a, b) => period[b] - period[a])

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-3 py-6 sm:px-6" data-testid="admin-usage">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold">
            <BarChart3 className="h-5 w-5 text-[#0A3161]" aria-hidden="true" />Usage
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Totals only. Citizai doesn't record who used what.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="usage-days">Period</label>
          <select id="usage-days" value={days} onChange={e => setDays(Number(e.target.value))} className="min-h-9 rounded-md border bg-background px-2">
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
          </select>
        </div>
      </div>

      <RealtimeUsage />

      {isLoading || !data ? (
        <div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
      ) : (
        <>
          <section aria-label="Readers" className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Readers" value={data.readers.total} />
            <Tile label="Finished onboarding" value={data.readers.onboarded} />
            <Tile label="New, last 7 days" value={data.readers.newLast7Days} />
            <Tile label="New, last 30 days" value={data.readers.newLast30Days} />
            <Tile label="Stories stored" value={data.content.articles} />
            <Tile label="New stories, 24 h" value={data.content.articlesLastDay} />
          </section>

          <FeatureTable title="Features used" note="Counted since this page launched (Dec. 2, 2026); public pages, open feeds and more app features since Dec. 30, 2026. Earlier use wasn't recorded."
            events={features.filter(event => !event.startsWith(EXPLORE))} week={week} period={period} days={days} />
          <FeatureTable title="Explore tools used" note="Each Explore tool by its name, since Dec. 30, 2026."
            events={features.filter(event => event.startsWith(EXPLORE))} week={week} period={period} days={days} label={event => event.slice(EXPLORE.length)} />

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.aiToday && (
              <Card data-testid="card-ai-today">
                <CardHeader className="pb-2"><CardTitle className="text-base">AI spending today (UTC)</CardTitle></CardHeader>
                <CardContent className="space-y-1 text-sm">
                  <p className="tabular-nums">{fmt(data.aiToday.requests)} of {fmt(data.aiToday.requestLimit)} requests</p>
                  <p className="tabular-nums">About ${data.aiToday.estimatedUsd.toFixed(2)} of the ${data.aiToday.budgetUsd.toFixed(2)} daily budget</p>
                  <p className="text-xs text-muted-foreground">{data.aiToday.stopped
                    ? "Limit reached: AI features are paused until midnight UTC. Cached answers still work."
                    : "Estimated from Gemini's token counts. AI stops for the day when either limit is reached."}</p>
                </CardContent>
              </Card>
            )}
            <SignupTable rows={data.signup ?? {}} />
            <CountTable title="Readers by place" rows={data.places} />
            <CountTable title="Readers by language" rows={data.languages} labels={LANGUAGE_LABELS} />
            <CountTable title="AI choice" rows={data.aiChoice} labels={AI_LABELS} />
            <CountTable title="Feed order" rows={data.feedOrder} labels={{ tailored: "Tailored to me", latest: "Just the latest" }} />
            <CountTable title="What readers keep" rows={data.saved} labels={SAVED_LABELS} />
            <CountTable title={`AI outputs created, last ${days} days`} rows={Object.fromEntries(data.aiOutputs.map(a => [a.scope, a.outputs]))} />
          </div>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Legislative imports</CardTitle></CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-1.5 pr-3 font-medium">Place</th>
                    <th className="py-1.5 pr-3 text-right font-medium">Bills</th>
                    <th className="py-1.5 pr-3 font-medium">Last success</th>
                    <th className="py-1.5 font-medium">Problem</th>
                  </tr>
                </thead>
                <tbody>
                  {data.legislation.map(row => (
                    <tr key={row.jurisdiction} className="border-b last:border-0 align-top">
                      <td className="py-1.5 pr-3">{PLACE_CODES[row.jurisdiction] ?? row.jurisdiction}</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">{fmt(row.bills)}</td>
                      <td className="py-1.5 pr-3">{dateTime(row.lastSuccess)}</td>
                      <td className="py-1.5 text-muted-foreground">{row.error ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            Visitors and page views are in{" "}
            <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
              Cloudflare Web Analytics<ExternalLink className="ml-0.5 inline h-3 w-3" aria-label="opens in a new tab" />
            </a>. Updated {dateTime(data.generatedAt)}.
          </p>
        </>
      )}
    </main>
  )
}

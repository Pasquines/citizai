import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

type Realtime = {
  now: string
  windowMinutes: number
  activeReaders: number
  minutes: Array<{ minute: string; readers: number; actions: number }>
  byEvent: Array<{ event: string; count: number }>
  byPlace: Record<string, number>
  latest: Array<{ at: string; event: string }>
}

const POLL_MS = 5000
const fmt = (n: number) => n.toLocaleString("en-US")
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })

function ago(iso: string, now: number) {
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (seconds < 60) return `${seconds}s ago`
  return `${Math.floor(seconds / 60)} min ago`
}

/** Readers per minute, oldest to newest: one navy series, so no legend. */
function MinuteBars({ minutes }: { minutes: Realtime["minutes"] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...minutes.map(m => m.readers))
  const shown = hover == null ? null : minutes[hover]
  const total = minutes.reduce((sum, m) => sum + m.actions, 0)
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
        <span>Readers per minute</span>
        <span className="tabular-nums" aria-hidden="true">
          {shown ? `${clock(shown.minute)} · ${fmt(shown.readers)} reader${shown.readers === 1 ? "" : "s"} · ${fmt(shown.actions)} action${shown.actions === 1 ? "" : "s"}` : `${fmt(total)} actions in ${minutes.length} min`}
        </span>
      </div>
      <div
        className="relative flex h-28 items-end border-b border-border"
        role="img"
        aria-label={`Readers per minute over the last ${minutes.length} minutes. Most in one minute: ${fmt(max)}. This minute: ${fmt(minutes.at(-1)?.readers ?? 0)}.`}
        onMouseLeave={() => setHover(null)}
      >
        {minutes.map((m, i) => (
          <div key={m.minute} className="flex h-full flex-1 items-end justify-center px-px" onMouseEnter={() => setHover(i)}>
            <div
              className={`w-full max-w-6 rounded-t-[4px] transition-[height] duration-500 motion-reduce:transition-none ${hover === i ? "bg-[#1d4f8f] dark:bg-[#b9cdea]" : "bg-[#0A3161] dark:bg-[#8fb0e0]"}`}
              style={{ height: m.readers ? `${Math.max(4, (m.readers / max) * 100)}%` : "0" }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted-foreground tabular-nums" aria-hidden="true">
        <span>-{minutes.length} min</span>
        <span>now</span>
      </div>
    </div>
  )
}

/** "Right now": an analytics-style realtime view, refreshed every 5 seconds. Totals only. */
export default function RealtimeUsage() {
  const [now, setNow] = useState(Date.now())
  const { data, isLoading, isError, dataUpdatedAt } = useQuery<Realtime>({
    queryKey: ["/api/admin/realtime"],
    queryFn: async () => {
      const res = await fetch("/api/admin/realtime", { credentials: "include" })
      if (!res.ok) throw new Error(String(res.status))
      return res.json()
    },
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
    retry: false,
  })

  // Keeps "12s ago" current between refreshes.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const places = Object.entries(data?.byPlace ?? {}).sort((a, b) => b[1] - a[1])

  return (
    <Card data-testid="realtime-usage">
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600" />
          </span>
          Right now
          <span className="text-xs font-normal text-muted-foreground">
            {isError ? "Live view unavailable" : dataUpdatedAt ? `Updated ${ago(new Date(dataUpdatedAt).toISOString(), now)}` : "Connecting…"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading || !data ? (
          <Skeleton className="h-40" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <div>
                <p className="text-6xl font-semibold leading-none tabular-nums" data-testid="realtime-active">{fmt(data.activeReaders)}</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  signed-in reader{data.activeReaders === 1 ? "" : "s"} active in the last {data.windowMinutes} minutes
                </p>
              </div>
              <MinuteBars minutes={data.minutes} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <section aria-labelledby="rt-features">
                <h3 id="rt-features" className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Features, last {data.windowMinutes} min</h3>
                {data.byEvent.length === 0 ? <p className="text-sm text-muted-foreground">Nothing yet.</p> : (
                  <table className="w-full text-sm">
                    <tbody>
                      {data.byEvent.slice(0, 8).map(row => (
                        <tr key={row.event} className="border-b last:border-0">
                          <td className="py-1 pr-2">{row.event}</td>
                          <td className="py-1 text-right tabular-nums">{fmt(row.count)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
              <section aria-labelledby="rt-places">
                <h3 id="rt-places" className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Active readers by place</h3>
                {places.length === 0 ? <p className="text-sm text-muted-foreground">Nothing yet.</p> : (
                  <table className="w-full text-sm">
                    <tbody>
                      {places.map(([place, count]) => (
                        <tr key={place} className="border-b last:border-0">
                          <td className="py-1 pr-2">{place}</td>
                          <td className="py-1 text-right tabular-nums">{fmt(count)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </section>
              <section aria-labelledby="rt-latest" className="sm:col-span-2">
                <h3 id="rt-latest" className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Latest activity</h3>
                {data.latest.length === 0 ? <p className="text-sm text-muted-foreground">Nothing yet.</p> : (
                  <ul className="divide-y text-sm">
                    {data.latest.slice(0, 6).map(item => (
                      <li key={`${item.at}-${item.event}`} className="flex justify-between gap-3 py-1">
                        <span>{item.event}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{ago(item.at, now)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          Held in the server's memory for {data?.windowMinutes ?? 30} minutes and never saved. Readers are counted, not identified. Visitors who aren't signed in are in Cloudflare Web Analytics.
        </p>
      </CardContent>
    </Card>
  )
}

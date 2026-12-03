import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { CountBadge } from "@/components/ui/count-badge"
import { FileText, Bell, Trash2, Plus, ExternalLink } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { readWatchedBills, unwatchBill, watchBill, WATCHED_BILLS_EVENT, type WatchedBill } from "@/lib/watched-bills"

function useBillWatcher() {
  const [bills, setBills] = useState<WatchedBill[]>(readWatchedBills)

  // Bills followed from search results or legislative updates show up here right away.
  useEffect(() => {
    const sync = () => setBills(readWatchedBills())
    window.addEventListener(WATCHED_BILLS_EVENT, sync)
    return () => window.removeEventListener(WATCHED_BILLS_EVENT, sync)
  }, [])

  const add = (name: string) => setBills(watchBill(name))
  const remove = (id: string) => setBills(unwatchBill(id))

  return { bills, add, remove }
}

export default function CivicBillWatcher() {
  const [input, setInput] = useState("")
  const [showInput, setShowInput] = useState(false)
  const { bills, add, remove } = useBillWatcher()
  const { toast } = useToast()

  const handleAdd = () => {
    if (!input.trim()) return
    add(input)
    toast({ title: `Watching "${input.trim()}"` })
    setInput("")
    setShowInput(false)
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#0A3161]" />
            Bill watchlist
            {bills.length > 0 && (
              <CountBadge tone="quiet" count={bills.length} />
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowInput(v => !v)}
          >
            <Plus className="h-4 w-4 mr-1" />
            Watch a bill
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {showInput && (
          <div className="flex gap-2">
            <Input
              placeholder="e.g. HR 1234, S. 567, Infrastructure Act..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") handleAdd() }}
              className="text-sm"
              autoFocus
            />
            <Button size="sm" onClick={handleAdd}>Add</Button>
          </div>
        )}
        {bills.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-2">
            Track bills you care about. Add a bill number or name, or use "Follow this bill" in bill search.
          </p>
        ) : (
          <div className="space-y-2">
            {bills.map(bill => (
              <div key={bill.id} className="flex items-center justify-between gap-2 p-2 rounded-md border">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="h-4 w-4 text-muted-foreground shrink-0" />
                  {bill.url ? (
                    <a href={bill.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1 text-sm font-medium hover:underline underline-offset-4">
                      <span className="truncate">{bill.name}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="sr-only">(official source, opens in a new tab)</span>
                    </a>
                  ) : (
                    <span className="text-sm font-medium truncate">{bill.name}</span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Badge variant="secondary" className="text-xs">
                    {new Date(bill.addedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      remove(bill.id)
                      toast({ title: `Removed "${bill.name}" from watchlist` })
                    }}
                    className="h-7 w-7 text-muted-foreground"
                    aria-label={`Remove ${bill.name} from watchlist`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        {bills.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Use the Bill Search tool on the dashboard to look up status for any of these bills.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { CountBadge } from "@/components/ui/count-badge"
import { FileText, Bell, BellOff, Trash2, Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface WatchedBill {
  id: string
  name: string
  notes?: string
  addedAt: string
}

function useBillWatcher() {
  const [bills, setBills] = useState<WatchedBill[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("citizai-watched-bills") || "[]")
    } catch { return [] }
  })

  const add = (name: string) => {
    const bill: WatchedBill = {
      id: crypto.randomUUID(),
      name: name.trim(),
      addedAt: new Date().toISOString(),
    }
    setBills(prev => {
      const next = [bill, ...prev].slice(0, 20)
      localStorage.setItem("citizai-watched-bills", JSON.stringify(next))
      return next
    })
    return bill
  }

  const remove = (id: string) => {
    setBills(prev => {
      const next = prev.filter(b => b.id !== id)
      localStorage.setItem("citizai-watched-bills", JSON.stringify(next))
      return next
    })
  }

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
            Track bills you care about. Add a bill number or name to watch it.
          </p>
        ) : (
          <div className="space-y-2">
            {bills.map(bill => (
              <div key={bill.id} className="flex items-center justify-between gap-2 p-2 rounded-md border">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium truncate">{bill.name}</span>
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

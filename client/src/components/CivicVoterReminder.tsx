import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Vote, Bell, Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface VoterReminderData {
  registrationExpiry?: string
  primaryDate?: string
  generalDate?: string
  pollingPlace?: string
}

export default function CivicVoterReminder() {
  const [data, setData] = useState<VoterReminderData>(() => {
    try { return JSON.parse(localStorage.getItem("citizai-voter-reminder") || "{}") }
    catch { return {} }
  })
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<VoterReminderData>(data)
  const { toast } = useToast()

  const save = () => {
    setData(draft)
    localStorage.setItem("citizai-voter-reminder", JSON.stringify(draft))
    setEditing(false)
    toast({ title: "Voter reminders saved" })
  }

  const hasAny = data.registrationExpiry || data.primaryDate || data.generalDate || data.pollingPlace

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Vote className="h-5 w-5 text-[#B31942]" />
              <span className="font-medium text-sm">Voter reminders</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setDraft(data); setEditing(v => !v) }}>
              {editing ? "Cancel" : hasAny ? "Edit" : "Set up"}
            </Button>
          </div>

          {editing ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Registration expires</label>
                  <Input
                    type="date"
                    value={draft.registrationExpiry || ""}
                    onChange={e => setDraft(d => ({ ...d, registrationExpiry: e.target.value }))}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Primary election date</label>
                  <Input
                    type="date"
                    value={draft.primaryDate || ""}
                    onChange={e => setDraft(d => ({ ...d, primaryDate: e.target.value }))}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">General election date</label>
                  <Input
                    type="date"
                    value={draft.generalDate || ""}
                    onChange={e => setDraft(d => ({ ...d, generalDate: e.target.value }))}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Polling place</label>
                  <Input
                    placeholder="e.g. 123 Main St"
                    value={draft.pollingPlace || ""}
                    onChange={e => setDraft(d => ({ ...d, pollingPlace: e.target.value }))}
                    className="text-sm"
                  />
                </div>
              </div>
              <Button size="sm" onClick={save} className="w-full">Save reminders</Button>
            </div>
          ) : hasAny ? (
            <div className="grid grid-cols-2 gap-2">
              {data.registrationExpiry && (
                <div className="p-2 rounded-md bg-muted/40">
                  <p className="text-xs text-muted-foreground">Registration expires</p>
                  <p className="text-sm font-medium">{new Date(data.registrationExpiry).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
                </div>
              )}
              {data.primaryDate && (
                <div className="p-2 rounded-md bg-muted/40">
                  <p className="text-xs text-muted-foreground">Primary election</p>
                  <p className="text-sm font-medium">{new Date(data.primaryDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
                </div>
              )}
              {data.generalDate && (
                <div className="p-2 rounded-md bg-muted/40">
                  <p className="text-xs text-muted-foreground">General election</p>
                  <p className="text-sm font-medium">{new Date(data.generalDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>
                </div>
              )}
              {data.pollingPlace && (
                <div className="p-2 rounded-md bg-muted/40">
                  <p className="text-xs text-muted-foreground">Polling place</p>
                  <p className="text-sm font-medium">{data.pollingPlace}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Save your voter registration expiry, election dates, and polling place for quick reference.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

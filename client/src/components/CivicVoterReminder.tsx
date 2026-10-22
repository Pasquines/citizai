import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Vote, Bell, Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy, useInterfaceLanguage } from "@/lib/interface-language"

interface VoterReminderData {
  registrationExpiry?: string
  primaryDate?: string
  generalDate?: string
  pollingPlace?: string
}

export default function CivicVoterReminder() {
  const ui = useInterfaceCopy()
  const locale = useInterfaceLanguage() === "es" ? "es-US" : "en-US"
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
    toast({ title: ui("Voter reminders saved", "Recordatorios electorales guardados") })
  }

  const hasAny = data.registrationExpiry || data.primaryDate || data.generalDate || data.pollingPlace

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Vote className="h-5 w-5 text-[#B31942]" />
              <span className="font-medium text-sm">{ui("Voter reminders", "Recordatorios electorales")}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setDraft(data); setEditing(v => !v) }}>
              {editing ? ui("Cancel", "Cancelar") : hasAny ? ui("Edit", "Editar") : ui("Set up", "Configurar")}
            </Button>
          </div>

          {editing ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">{ui("Registration expires", "Vencimiento del registro")}</label>
                  <Input
                    type="date"
                    value={draft.registrationExpiry || ""}
                    onChange={e => setDraft(d => ({ ...d, registrationExpiry: e.target.value }))}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">{ui("Primary election date", "Fecha de elecciones primarias")}</label>
                  <Input
                    type="date"
                    value={draft.primaryDate || ""}
                    onChange={e => setDraft(d => ({ ...d, primaryDate: e.target.value }))}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">{ui("General election date", "Fecha de elecciones generales")}</label>
                  <Input
                    type="date"
                    value={draft.generalDate || ""}
                    onChange={e => setDraft(d => ({ ...d, generalDate: e.target.value }))}
                    className="text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">{ui("Polling place", "Lugar de votación")}</label>
                  <Input
                    placeholder={ui("e.g. 123 Main St", "Ej.: 123 Main St")}
                    value={draft.pollingPlace || ""}
                    onChange={e => setDraft(d => ({ ...d, pollingPlace: e.target.value }))}
                    className="text-sm"
                  />
                </div>
              </div>
              <Button size="sm" onClick={save} className="w-full">{ui("Save reminders", "Guardar recordatorios")}</Button>
            </div>
          ) : hasAny ? (
            <div className="grid grid-cols-2 gap-2">
              {data.registrationExpiry && (
                <div className="p-2 rounded-md bg-muted/40">
                  <p className="text-xs text-muted-foreground">{ui("Registration expires", "Vencimiento del registro")}</p>
                  <p className="text-sm font-medium">{new Date(data.registrationExpiry).toLocaleDateString(locale, { month: "long", day: "numeric", year: "numeric" })}</p>
                </div>
              )}
              {data.primaryDate && (
                <div className="p-2 rounded-md bg-muted/40">
                  <p className="text-xs text-muted-foreground">{ui("Primary election", "Elecciones primarias")}</p>
                  <p className="text-sm font-medium">{new Date(data.primaryDate).toLocaleDateString(locale, { month: "long", day: "numeric", year: "numeric" })}</p>
                </div>
              )}
              {data.generalDate && (
                <div className="p-2 rounded-md bg-muted/40">
                  <p className="text-xs text-muted-foreground">{ui("General election", "Elecciones generales")}</p>
                  <p className="text-sm font-medium">{new Date(data.generalDate).toLocaleDateString(locale, { month: "long", day: "numeric", year: "numeric" })}</p>
                </div>
              )}
              {data.pollingPlace && (
                <div className="p-2 rounded-md bg-muted/40">
                  <p className="text-xs text-muted-foreground">{ui("Polling place", "Lugar de votación")}</p>
                  <p className="text-sm font-medium">{data.pollingPlace}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              {ui("Save your voter registration expiry, election dates, and polling place for quick reference.", "Guarda el vencimiento de tu registro electoral, las fechas de elecciones y tu lugar de votación para consultarlos fácilmente.")}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

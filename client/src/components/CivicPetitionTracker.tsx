import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { CountBadge } from "@/components/ui/count-badge"
import { FileText, Plus, Trash2, ExternalLink } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"

interface Petition {
  id: string
  title: string
  url?: string
  signedAt: string
  status: "active" | "closed" | "won"
}

const STATUS_COLORS: Record<string, string> = {
  active: "border-green-500 text-green-700 dark:border-green-400 dark:text-green-400",
  closed: "border-muted-foreground text-muted-foreground",
  won: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
}

function usePetitions() {
  const [petitions, setPetitions] = useState<Petition[]>(() => {
    try { return JSON.parse(localStorage.getItem("citizai-petitions") || "[]") }
    catch { return [] }
  })
  const save = (next: Petition[]) => {
    setPetitions(next)
    localStorage.setItem("citizai-petitions", JSON.stringify(next))
  }
  const add = (title: string, url?: string) => {
    const petition: Petition = { id: crypto.randomUUID(), title, url: url || undefined, signedAt: new Date().toISOString(), status: "active" }
    save([petition, ...petitions].slice(0, 20))
  }
  const cycle = (id: string) => {
    const cycle: Record<string, Petition["status"]> = { active: "won", won: "closed", closed: "active" }
    save(petitions.map(p => p.id === id ? { ...p, status: cycle[p.status] } : p))
  }
  const remove = (id: string) => save(petitions.filter(p => p.id !== id))
  return { petitions, add, cycle, remove }
}

export default function CivicPetitionTracker() {
  const ui = useInterfaceCopy()
  const statusLabel = (status: Petition["status"]) => ui(status, { active: "activa", closed: "cerrada", won: "lograda" }[status])
  const [showInput, setShowInput] = useState(false)
  const [title, setTitle] = useState("")
  const [url, setUrl] = useState("")
  const { petitions, add, cycle, remove } = usePetitions()
  const { toast } = useToast()

  const handleAdd = () => {
    if (!title.trim()) return
    add(title.trim(), url.trim() || undefined)
    toast({ title: ui("Petition logged", "Petición registrada") })
    setTitle(""); setUrl(""); setShowInput(false)
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#B31942]" />
            {ui("Petitions signed", "Peticiones firmadas")}
            {petitions.length > 0 && (
              <span className="inline-flex items-center gap-1 text-xs">
                <CountBadge tone="quiet" count={petitions.filter(p => p.status === "active").length} showZero />
                {ui("active", "activas")}
              </span>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowInput(v => !v)}>
            <Plus className="h-4 w-4 mr-1" />{ui("Log petition", "Registrar petición")}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {showInput && (
          <div className="space-y-2">
            <Input
              placeholder={ui("Petition title", "Título de la petición")}
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="text-sm"
              autoFocus
            />
            <Input
              placeholder={ui("URL (optional)", "URL (opcional)")}
              value={url}
              onChange={e => setUrl(e.target.value)}
              className="text-sm"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd} className="flex-1">{ui("Add", "Añadir")}</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowInput(false)}>{ui("Cancel", "Cancelar")}</Button>
            </div>
          </div>
        )}
        {petitions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-2">
            {ui("Log petitions you've signed to track your advocacy history.", "Registra las peticiones que has firmado para llevar un seguimiento de tu participación.")}
          </p>
        ) : (
          <div className="space-y-2">
            {petitions.map(p => (
              <div key={p.id} className="flex items-center gap-2 p-2 rounded-md border">
                <button
                  onClick={() => cycle(p.id)}
                  title={ui("Click to change status", "Haz clic para cambiar el estado")}
                >
                  <Badge variant="outline" className={`text-xs ${STATUS_COLORS[p.status]}`}>{statusLabel(p.status)}</Badge>
                </button>
                <span className="flex-1 text-sm min-w-0 truncate">{p.title}</span>
                <div className="flex items-center gap-1 shrink-0">
                  {p.url && (
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => window.open(p.url, "_blank", "noopener,noreferrer")}>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => remove(p.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

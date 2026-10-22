import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { StickyNote, Plus, Trash2, Pencil, Check } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy, useInterfaceLanguage } from "@/lib/interface-language"

interface CivicNote {
  id: string
  title: string
  body: string
  createdAt: string
}

function useNotes() {
  const [notes, setNotes] = useState<CivicNote[]>(() => {
    try { return JSON.parse(localStorage.getItem("citizai-civic-notes") || "[]") }
    catch { return [] }
  })
  const save = (next: CivicNote[]) => {
    setNotes(next)
    localStorage.setItem("citizai-civic-notes", JSON.stringify(next))
  }
  const add = (title: string, body: string) =>
    save([{ id: crypto.randomUUID(), title, body, createdAt: new Date().toISOString() }, ...notes].slice(0, 15))
  const update = (id: string, title: string, body: string) =>
    save(notes.map(n => n.id === id ? { ...n, title, body } : n))
  const remove = (id: string) => save(notes.filter(n => n.id !== id))
  return { notes, add, update, remove }
}

export default function CivicCivicNotes() {
  const ui = useInterfaceCopy()
  const locale = useInterfaceLanguage() === "es" ? "es-US" : "en-US"
  const { notes, add, update, remove } = useNotes()
  const { toast } = useToast()
  const [showNew, setShowNew] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  const [newBody, setNewBody] = useState("")
  const [editId, setEditId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState("")
  const [editBody, setEditBody] = useState("")

  const handleAdd = () => {
    if (!newBody.trim()) return
    add(newTitle.trim() || ui("Note", "Nota"), newBody.trim())
    toast({ title: ui("Note saved", "Nota guardada") })
    setNewTitle(""); setNewBody(""); setShowNew(false)
  }

  const startEdit = (n: CivicNote) => {
    setEditId(n.id); setEditTitle(n.title); setEditBody(n.body)
  }

  const saveEdit = () => {
    if (editId) { update(editId, editTitle.trim() || ui("Note", "Nota"), editBody.trim()); setEditId(null) }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <StickyNote className="h-5 w-5 text-amber-500" />
            {ui("Civic notes", "Notas cívicas")}
            {notes.length > 0 && <Badge variant="secondary" className="text-xs">{notes.length}</Badge>}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowNew(v => !v)}>
            <Plus className="h-4 w-4 mr-1" />{ui("Add note", "Añadir nota")}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {showNew && (
          <div className="space-y-2 p-3 rounded-md border bg-muted/20">
            <Input
              placeholder={ui("Title (optional)", "Título (opcional)")}
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              className="text-sm"
            />
            <Textarea
              placeholder={ui("Your civic note — meeting minutes, research, contacts, ideas...", "Tu nota cívica: actas de reuniones, investigación, contactos, ideas...")}
              value={newBody}
              onChange={e => setNewBody(e.target.value)}
              className="resize-none text-sm"
              rows={3}
              autoFocus
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd} className="flex-1">{ui("Save", "Guardar")}</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowNew(false)}>{ui("Cancel", "Cancelar")}</Button>
            </div>
          </div>
        )}

        {notes.length === 0 && !showNew ? (
          <p className="text-sm text-muted-foreground text-center py-2">
            {ui("Keep personal notes on issues, meetings, officials, and civic research.", "Guarda notas personales sobre temas, reuniones, funcionarios e investigación cívica.")}
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {notes.map(n => (
              <div key={n.id} className="p-2.5 rounded-md border">
                {editId === n.id ? (
                  <div className="space-y-2">
                    <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="text-sm" />
                    <Textarea value={editBody} onChange={e => setEditBody(e.target.value)} className="resize-none text-sm" rows={3} />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveEdit} className="flex-1">
                        <Check className="h-3.5 w-3.5 mr-1" />{ui("Save", "Guardar")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditId(null)}>{ui("Cancel", "Cancelar")}</Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-start gap-2 mb-1">
                      <p className="text-sm font-medium flex-1">{n.title}</p>
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(n)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => remove(n.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-3">{n.body}</p>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      {new Date(n.createdAt).toLocaleDateString(locale, { month: "short", day: "numeric" })}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

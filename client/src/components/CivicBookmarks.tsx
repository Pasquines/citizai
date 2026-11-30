import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { CountBadge } from "@/components/ui/count-badge"
import { Bookmark, Plus, Trash2, ExternalLink } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"

interface CivicBookmark {
  id: string
  title: string
  url: string
  category: string
  savedAt: string
}

function useBookmarks() {
  const [bookmarks, setBookmarks] = useState<CivicBookmark[]>(() => {
    try { return JSON.parse(localStorage.getItem("citizai-bookmarks") || "[]") }
    catch { return [] }
  })
  const save = (next: CivicBookmark[]) => {
    setBookmarks(next)
    localStorage.setItem("citizai-bookmarks", JSON.stringify(next))
  }
  const add = (title: string, url: string, category: string) =>
    save([{ id: crypto.randomUUID(), title, url, category, savedAt: new Date().toISOString() }, ...bookmarks].slice(0, 25))
  const remove = (id: string) => save(bookmarks.filter(b => b.id !== id))
  return { bookmarks, add, remove }
}

const CATEGORIES = ["government", "voting", "news", "legal", "local", "other"]

export default function CivicBookmarks() {
  const ui = useInterfaceCopy()
  const categoryLabels: Record<string, string> = {
    government: "gobierno", voting: "votación", news: "noticias", legal: "legal", local: "local", other: "otro",
  }
  const [showAdd, setShowAdd] = useState(false)
  const [title, setTitle] = useState("")
  const [url, setUrl] = useState("")
  const [category, setCategory] = useState("other")
  const { bookmarks, add, remove } = useBookmarks()
  const { toast } = useToast()

  const handleAdd = () => {
    if (!title.trim() || !url.trim()) return
    const fullUrl = url.startsWith("http") ? url : `https://${url}`
    add(title.trim(), fullUrl, category)
    toast({ title: ui("Bookmark saved", "Marcador guardado") })
    setTitle(""); setUrl(""); setCategory("other"); setShowAdd(false)
  }

  const CATEGORY_COLORS: Record<string, string> = {
    government: "border-[#0A3161] text-[#0A3161] dark:border-blue-400 dark:text-blue-400",
    voting: "border-[#B31942] text-[#B31942]",
    news: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
    legal: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
    local: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
    other: "border-muted-foreground text-muted-foreground",
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[#0A3161]" />
            {ui("Civic bookmarks", "Marcadores cívicos")}
            {bookmarks.length > 0 && <CountBadge tone="quiet" count={bookmarks.length} />}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowAdd(v => !v)}>
            <Plus className="h-4 w-4 mr-1" />{ui("Add", "Añadir")}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {showAdd && (
          <div className="space-y-2 p-3 rounded-md border bg-muted/20">
            <Input placeholder={ui("Title", "Título")} value={title} onChange={e => setTitle(e.target.value)} className="text-sm" autoFocus />
            <Input placeholder="URL" value={url} onChange={e => setUrl(e.target.value)} className="text-sm" />
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full text-sm rounded-md border border-input bg-background px-3 py-2 focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{ui(c, categoryLabels[c])}</option>)}
            </select>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd} className="flex-1">{ui("Save", "Guardar")}</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowAdd(false)}>{ui("Cancel", "Cancelar")}</Button>
            </div>
          </div>
        )}
        {bookmarks.length === 0 && !showAdd ? (
          <p className="text-sm text-muted-foreground text-center py-2">
            {ui("Save useful civic websites for quick access.", "Guarda sitios web cívicos útiles para acceder a ellos fácilmente.")}
          </p>
        ) : (
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {bookmarks.map(b => (
              <div key={b.id} className="flex items-center gap-2 p-2 rounded-md border">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-medium truncate">{b.title}</span>
                    <Badge variant="outline" className={`text-xs ${CATEGORY_COLORS[b.category] ?? ""}`}>{ui(b.category, categoryLabels[b.category] ?? b.category)}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{b.url}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7"
                    onClick={() => window.open(b.url, "_blank", "noopener,noreferrer")}>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => remove(b.id)}>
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

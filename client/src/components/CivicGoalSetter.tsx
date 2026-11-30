import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Target, Plus, Check, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"

interface CivicGoal {
  id: string
  text: string
  done: boolean
  createdAt: string
}

function useGoals() {
  const [goals, setGoals] = useState<CivicGoal[]>(() => {
    try { return JSON.parse(localStorage.getItem("citizai-civic-goals") || "[]") }
    catch { return [] }
  })
  const save = (next: CivicGoal[]) => {
    setGoals(next)
    localStorage.setItem("citizai-civic-goals", JSON.stringify(next))
  }
  const add = (text: string) => save([{ id: crypto.randomUUID(), text, done: false, createdAt: new Date().toISOString() }, ...goals].slice(0, 10))
  const toggle = (id: string) => save(goals.map(g => g.id === id ? { ...g, done: !g.done } : g))
  const remove = (id: string) => save(goals.filter(g => g.id !== id))
  return { goals, add, toggle, remove }
}

export default function CivicGoalSetter() {
  const ui = useInterfaceCopy()
  const [input, setInput] = useState("")
  const [showInput, setShowInput] = useState(false)
  const { goals, add, toggle, remove } = useGoals()
  const { toast } = useToast()

  const handleAdd = () => {
    if (!input.trim()) return
    add(input.trim())
    toast({ title: ui("Civic goal added!", "¡Meta cívica añadida!") })
    setInput("")
    setShowInput(false)
  }

  const done = goals.filter(g => g.done).length

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-foreground" />
            {ui("My civic goals", "Mis metas cívicas")}
            {goals.length > 0 && (
              <Badge variant="secondary" className="text-xs">{done}/{goals.length}</Badge>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setShowInput(v => !v)}>
            <Plus className="h-4 w-4 mr-1" />{ui("Add goal", "Añadir meta")}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {showInput && (
          <div className="flex gap-2">
            <Input
              placeholder={ui("e.g. Attend a city council meeting this month", "Ej.: asistir a una reunión del concejo municipal este mes")}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") handleAdd() }}
              className="text-sm"
              autoFocus
            />
            <Button size="sm" onClick={handleAdd}>{ui("Add", "Añadir")}</Button>
          </div>
        )}
        {goals.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-2">
            {ui("Set personal civic goals — attending meetings, contacting officials, registering to vote, and more.", "Establece metas cívicas personales: asistir a reuniones, contactar a funcionarios, registrarte para votar y más.")}
          </p>
        ) : (
          <div className="space-y-2">
            {goals.map(g => (
              <div key={g.id} className="flex items-center gap-2 p-2 rounded-md border">
                <button
                  onClick={() => toggle(g.id)}
                  className={`shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    g.done ? "bg-green-500 border-green-500" : "border-muted-foreground"
                  }`}
                  title={g.done ? ui("Mark incomplete", "Marcar como pendiente") : ui("Mark complete", "Marcar como completada")}
                >
                  {g.done && <Check className="h-3 w-3 text-white" />}
                </button>
                <span className={`flex-1 text-sm ${g.done ? "line-through text-muted-foreground" : ""}`}>
                  {g.text}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(g.id)}
                  className="h-7 w-7 text-muted-foreground shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

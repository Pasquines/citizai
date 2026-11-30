import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckSquare, Square, RefreshCw } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"

interface ChecklistItem {
  id: string
  label: string
  category: "voting" | "contact" | "attend" | "research" | "advocate"
}

const ANNUAL_CHECKLIST: ChecklistItem[] = [
  { id: "register", label: "Confirm voter registration is current", category: "voting" },
  { id: "polling", label: "Find my polling place", category: "voting" },
  { id: "primary", label: "Vote in primary election", category: "voting" },
  { id: "general", label: "Vote in general election", category: "voting" },
  { id: "council", label: "Attend one city council meeting", category: "attend" },
  { id: "school", label: "Attend one school board meeting", category: "attend" },
  { id: "senator", label: "Contact my U.S. senators once", category: "contact" },
  { id: "rep", label: "Contact my U.S. representative once", category: "contact" },
  { id: "local", label: "Contact a local official once", category: "contact" },
  { id: "budget", label: "Review my city's annual budget summary", category: "research" },
  { id: "ballot", label: "Research all candidates before voting", category: "research" },
  { id: "petition", label: "Sign or create a civic petition", category: "advocate" },
  { id: "volunteer", label: "Volunteer for a civic cause", category: "advocate" },
  { id: "letter", label: "Write a letter to an editor or official", category: "advocate" },
]

const CATEGORY_COLORS: Record<string, string> = {
  voting: "border-[#B31942] text-[#B31942]",
  contact: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  attend: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  research: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  advocate: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

const STORAGE_KEY = "citizai-annual-checklist"

function useChecklist() {
  const [checked, setChecked] = useState<Set<string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")
      const year = new Date().getFullYear()
      return new Set<string>(saved.year === year ? saved.checked : [])
    } catch { return new Set<string>() }
  })

  const toggle = (id: string) => {
    setChecked(prev => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      const year = new Date().getFullYear()
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ year, checked: [...next] }))
      return next
    })
  }

  const reset = () => {
    setChecked(new Set())
    localStorage.removeItem(STORAGE_KEY)
  }

  return { checked, toggle, reset }
}

export default function CivicChecklistWidget() {
  const ui = useInterfaceCopy()
  const itemLabels: Record<string, string> = {
    register: "Confirmar que mi registro electoral está vigente", polling: "Encontrar mi lugar de votación",
    primary: "Votar en las elecciones primarias", general: "Votar en las elecciones generales",
    council: "Asistir a una reunión del concejo municipal", school: "Asistir a una reunión de la junta escolar",
    senator: "Contactar a mis senadores de EE. UU. una vez", rep: "Contactar a mi representante de EE. UU. una vez",
    local: "Contactar a un funcionario local una vez", budget: "Revisar el resumen del presupuesto anual de mi ciudad",
    ballot: "Investigar a todos los candidatos antes de votar", petition: "Firmar o crear una petición cívica",
    volunteer: "Ser voluntario en una causa cívica", letter: "Escribir una carta a un editor o funcionario",
  }
  const categories: Record<string, string> = {
    voting: "votación", contact: "contacto", attend: "asistencia", research: "investigación", advocate: "participación",
  }
  const { checked, toggle, reset } = useChecklist()
  const done = checked.size
  const total = ANNUAL_CHECKLIST.length
  const pct = Math.round((done / total) * 100)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-green-600 dark:text-green-400" />
            {ui("Annual civic checklist", "Lista cívica anual")}
            <Badge variant="secondary" className="text-xs">{done}/{total} {ui("done", "completados")} · {pct}%</Badge>
          </div>
          <Button variant="ghost" size="sm" onClick={reset} title={ui("Reset for new year", "Reiniciar para el nuevo año")}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="w-full h-1.5 rounded-full bg-muted mb-3">
          <div
            className="h-1.5 rounded-full bg-green-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
          {ANNUAL_CHECKLIST.map(item => (
            <button
              key={item.id}
              onClick={() => toggle(item.id)}
              className={`w-full flex items-center gap-2.5 p-2 rounded-md hover-elevate text-left ${
                checked.has(item.id) ? "opacity-60" : ""
              }`}
            >
              {checked.has(item.id) ? (
                <CheckSquare className="h-4 w-4 text-green-500 shrink-0" />
              ) : (
                <Square className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <span className={`text-sm flex-1 ${checked.has(item.id) ? "line-through" : ""}`}>
                {ui(item.label, itemLabels[item.id])}
              </span>
              <Badge variant="outline" className={`text-xs shrink-0 ${CATEGORY_COLORS[item.category]}`}>
                {ui(item.category, categories[item.category])}
              </Badge>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

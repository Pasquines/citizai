import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Target, Plus, CheckCircle2, Circle, Trash2, Sparkles } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"

interface CivicGoal {
  id: string
  text: string
  category: "voting" | "advocacy" | "community" | "education" | "environment" | "other"
  completed: boolean
  createdAt: string
}

const SUGGESTED_GOALS = [
  { text: "Register to vote", category: "voting" as const },
  { text: "Attend a city council meeting", category: "advocacy" as const },
  { text: "Contact my representative about a local issue", category: "advocacy" as const },
  { text: "Volunteer with a local organization", category: "community" as const },
  { text: "Read my city's annual budget", category: "education" as const },
  { text: "Join a neighborhood watch or association", category: "community" as const },
  { text: "Sign up for local emergency alerts", category: "community" as const },
  { text: "Learn about a ballot measure before voting", category: "voting" as const },
]

const CAT_COLORS: Record<string, string> = {
  voting: "border-[#B31942] text-[#B31942]",
  advocacy: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  community: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  education: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  environment: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  other: "border-muted-foreground text-muted-foreground",
}

const STORAGE_KEY = "citizai-civic-goals"

export default function CivicCivicGoals() {
  const [goals, setGoals] = useState<CivicGoal[]>([])
  const [newGoal, setNewGoal] = useState("")
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) setGoals(JSON.parse(stored))
    } catch {}
  }, [])

  const save = (updated: CivicGoal[]) => {
    setGoals(updated)
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)) } catch {}
  }

  const addGoal = (text: string, category: CivicGoal["category"] = "other") => {
    if (!text.trim()) return
    save([...goals, { id: Date.now().toString(), text: text.trim(), category, completed: false, createdAt: new Date().toISOString() }])
    setNewGoal("")
  }

  const toggle = (id: string) => save(goals.map(g => g.id === id ? { ...g, completed: !g.completed } : g))
  const remove = (id: string) => save(goals.filter(g => g.id !== id))

  const completed = goals.filter(g => g.completed).length
  const pct = goals.length > 0 ? Math.round((completed / goals.length) * 100) : 0

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-[#B31942]" />
            My civic goals
            {goals.length > 0 && (
              <Badge variant="outline" className="text-xs">{completed}/{goals.length}</Badge>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setExpanded(v => !v)}>
            {expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && (
        <CardContent className="space-y-3">
          {goals.length > 0 && (
            <div>
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>{pct}% complete</span>
                <span>{completed} of {goals.length} done</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full rounded-full bg-secondary dark:bg-blue-400 transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}

          <div className="space-y-1">
            {goals.map((goal) => (
              <div key={goal.id} className="flex items-center gap-2 group">
                <button onClick={() => toggle(goal.id)} className="shrink-0">
                  {goal.completed
                    ? <CheckCircle2 className="h-4 w-4 text-green-500" />
                    : <Circle className="h-4 w-4 text-muted-foreground" />}
                </button>
                <span className={`text-sm flex-1 ${goal.completed ? "line-through text-muted-foreground" : ""}`}>{goal.text}</span>
                <Badge variant="outline" className={`text-xs shrink-0 ${CAT_COLORS[goal.category]}`}>{goal.category}</Badge>
                <button onClick={() => remove(goal.id)} className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-[#B31942]" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              placeholder="Add a civic goal..."
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") addGoal(newGoal) }}
              className="text-sm"
            />
            <Button size="icon" onClick={() => addGoal(newGoal)} disabled={!newGoal.trim()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {goals.length === 0 && (
            <div>
              <p className="text-xs font-semibold mb-1 flex items-center gap-1"><Sparkles className="h-3.5 w-3.5 text-amber-500" />Suggested goals</p>
              <div className="grid grid-cols-1 gap-1">
                {SUGGESTED_GOALS.map((sg, i) => (
                  <button key={i} onClick={() => addGoal(sg.text, sg.category)}
                    className="text-left text-xs text-foreground dark:text-blue-400 hover:underline flex items-center gap-1">
                    <Plus className="h-3 w-3 shrink-0" />{sg.text}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { BookOpen } from "lucide-react"

const DAILY_GOAL = 3

export default function CivicReadingTracker() {
  const [articlesRead, setArticlesRead] = useState(0)

  useEffect(() => {
    const today = new Date().toDateString()
    const stored = localStorage.getItem("citizai-reading-tracker")
    if (stored) {
      try {
        const data = JSON.parse(stored)
        if (data.date === today) {
          setArticlesRead(data.count || 0)
        } else {
          localStorage.setItem("citizai-reading-tracker", JSON.stringify({ date: today, count: 0 }))
          setArticlesRead(0)
        }
      } catch {
        setArticlesRead(0)
      }
    }

    // Listen for custom events when articles are opened
    const handler = () => {
      const todayCheck = new Date().toDateString()
      const current = localStorage.getItem("citizai-reading-tracker")
      let count = 0
      if (current) {
        try {
          const data = JSON.parse(current)
          count = data.date === todayCheck ? (data.count || 0) : 0
        } catch { /* */ }
      }
      count += 1
      localStorage.setItem("citizai-reading-tracker", JSON.stringify({ date: todayCheck, count }))
      setArticlesRead(count)
    }
    window.addEventListener("citizai:article-read", handler)
    return () => window.removeEventListener("citizai:article-read", handler)
  }, [])

  const pct = Math.min(100, Math.round((articlesRead / DAILY_GOAL) * 100))
  const done = articlesRead >= DAILY_GOAL

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-3">
          <BookOpen className={`h-5 w-5 shrink-0 ${done ? "text-green-600 dark:text-green-400" : "text-foreground"}`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Daily reading goal
              </span>
              <span className={`text-xs font-semibold ${done ? "text-green-600 dark:text-green-400" : "text-foreground"}`}>
                {articlesRead} / {DAILY_GOAL} articles {done ? "— Goal met!" : ""}
              </span>
            </div>
            <Progress value={pct} className="h-1.5" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

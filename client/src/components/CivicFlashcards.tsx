import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BookOpen, Sparkles, ChevronLeft, ChevronRight, RotateCcw, CheckCircle2, XCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Flashcard {
  question: string
  answer: string
  category: string
  difficulty: "easy" | "medium" | "hard"
}

interface CivicFlashcardsProps {
  location?: string
  language?: string
}

const DIFF_COLORS: Record<string, string> = {
  easy: "text-green-600 dark:text-green-400",
  medium: "text-amber-500",
  hard: "text-[#B31942]",
}

export default function CivicFlashcards({ location, language = "en" }: CivicFlashcardsProps) {
  const [cards, setCards] = useState<Flashcard[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [score, setScore] = useState({ correct: 0, incorrect: 0 })
  const [answered, setAnswered] = useState<Set<number>>(new Set())
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/flashcards", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setCards(data.cards || [])
      setExpanded(true)
      setCurrentIndex(0)
      setFlipped(false)
      setScore({ correct: 0, incorrect: 0 })
      setAnswered(new Set())
    },
    onError: () => toast({ title: "Could not load flashcards", variant: "destructive" }),
  })

  const card = cards?.[currentIndex]
  const total = cards?.length ?? 0
  const done = answered.size === total && total > 0

  const next = () => { setCurrentIndex(i => Math.min(i + 1, total - 1)); setFlipped(false) }
  const prev = () => { setCurrentIndex(i => Math.max(i - 1, 0)); setFlipped(false) }

  const answer = (correct: boolean) => {
    if (answered.has(currentIndex)) return
    setScore(s => ({ ...s, [correct ? "correct" : "incorrect"]: s[correct ? "correct" : "incorrect"] + 1 }))
    setAnswered(prev => new Set(prev).add(currentIndex))
    setTimeout(next, 300)
  }

  const reset = () => {
    setCurrentIndex(0); setFlipped(false)
    setScore({ correct: 0, incorrect: 0 })
    setAnswered(new Set())
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-purple-500" />
            Civics flashcards
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (cards) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!cards && !mutation.isPending ? "Start quiz" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && cards && (
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{currentIndex + 1} of {total}</span>
            <span>{answered.size} answered · <span className="text-green-600 dark:text-green-400">{score.correct} correct</span> · <span className="text-[#B31942]">{score.incorrect} incorrect</span></span>
          </div>

          {done ? (
            <div className="bg-muted rounded-md p-4 text-center space-y-2">
              <p className="text-sm font-semibold">Quiz complete!</p>
              <p className="text-2xl font-bold text-foreground dark:text-blue-400">{score.correct}/{total}</p>
              <p className="text-xs text-muted-foreground">{score.correct === total ? "Perfect score!" : score.correct >= total * 0.7 ? "Great job!" : "Keep practicing!"}</p>
              <Button size="sm" variant="outline" onClick={reset}><RotateCcw className="h-3.5 w-3.5 mr-1" />Retry</Button>
            </div>
          ) : card ? (
            <div>
              <div
                className="bg-muted rounded-md p-4 min-h-[100px] flex flex-col items-center justify-center cursor-pointer text-center gap-2"
                onClick={() => setFlipped(v => !v)}
              >
                <p className="text-xs text-muted-foreground">{card.category} · <span className={DIFF_COLORS[card.difficulty]}>{card.difficulty}</span> · click to {flipped ? "see question" : "reveal answer"}</p>
                <p className="text-sm font-medium">{flipped ? card.answer : card.question}</p>
              </div>

              {flipped && !answered.has(currentIndex) && (
                <div className="flex gap-2 mt-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => answer(false)}>
                    <XCircle className="h-3.5 w-3.5 mr-1 text-[#B31942]" />Got it wrong
                  </Button>
                  <Button size="sm" className="flex-1 bg-green-600 dark:bg-green-700" onClick={() => answer(true)}>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />Got it right
                  </Button>
                </div>
              )}

              <div className="flex gap-2 mt-2">
                <Button variant="ghost" size="sm" onClick={prev} disabled={currentIndex === 0}><ChevronLeft className="h-4 w-4" /></Button>
                <div className="flex-1 flex justify-center gap-1 items-center">
                  {cards.map((_, i) => (
                    <button key={i} onClick={() => { setCurrentIndex(i); setFlipped(false) }}
                      className={`h-1.5 rounded-full transition-all ${i === currentIndex ? "w-4 bg-secondary dark:bg-blue-400" : answered.has(i) ? "w-1.5 bg-green-500" : "w-1.5 bg-muted-foreground/30"}`}
                    />
                  ))}
                </div>
                <Button variant="ghost" size="sm" onClick={next} disabled={currentIndex === total - 1}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">AI-generated civics questions. Some answers may vary by jurisdiction.</p>
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Brain, Sparkles, CheckCircle, XCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface QuizQuestion {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

export default function CivicCivicQuiz() {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null)
  const [currentQ, setCurrentQ] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/civics-quiz", {})
      return res.json()
    },
    onSuccess: (data) => {
      setQuestions(data.questions || [])
      setCurrentQ(0); setSelected(null); setScore(0); setDone(false)
    },
    onError: () => toast({ title: "Could not load quiz", variant: "destructive" }),
  })

  const handleAnswer = (idx: number) => {
    if (selected !== null) return
    setSelected(idx)
    if (questions && idx === questions[currentQ].correctIndex) {
      setScore(s => s + 1)
    }
  }

  const next = () => {
    if (!questions) return
    if (currentQ < questions.length - 1) {
      setCurrentQ(q => q + 1)
      setSelected(null)
    } else {
      setDone(true)
    }
  }

  const restart = () => { setCurrentQ(0); setSelected(null); setScore(0); setDone(false); mutation.mutate() }

  const q = questions?.[currentQ]

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Civics quiz
          </div>
          {!questions && !mutation.isPending && (
            <Button variant="ghost" size="sm" onClick={() => mutation.mutate()}>
              <Sparkles className="h-4 w-4 mr-1" />Start quiz
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!questions && !mutation.isPending && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Test your knowledge of U.S. government and civics with AI-generated questions.
          </p>
        )}

        {mutation.isPending && (
          <div className="flex items-center justify-center py-6 gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />Generating quiz...
          </div>
        )}

        {done && questions && (
          <div className="text-center py-4 space-y-3">
            <div className="text-4xl font-black">{score}/{questions.length}</div>
            <p className="text-sm text-muted-foreground">
              {score === questions.length ? "Perfect score! Outstanding civic knowledge." :
               score >= questions.length * 0.7 ? "Great job! Solid civic knowledge." :
               score >= questions.length * 0.5 ? "Not bad. Keep learning!" :
               "Keep studying! Civics knowledge is power."}
            </p>
            <Button onClick={restart} size="sm">
              <Sparkles className="h-4 w-4 mr-1" />Try again
            </Button>
          </div>
        )}

        {q && !done && (
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs text-muted-foreground">Question {currentQ + 1} of {questions!.length}</p>
              <Badge variant="secondary" className="text-xs">Score: {score}</Badge>
            </div>
            <p className="text-sm font-medium leading-snug">{q.question}</p>
            <div className="space-y-2">
              {q.options.map((opt, i) => {
                let variant: "outline" | "default" | "ghost" = "outline"
                let extraClass = ""
                if (selected !== null) {
                  if (i === q.correctIndex) extraClass = "border-green-500 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300"
                  else if (i === selected && i !== q.correctIndex) extraClass = "border-red-400 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                }
                return (
                  <button
                    key={i}
                    onClick={() => handleAnswer(i)}
                    disabled={selected !== null}
                    className={`w-full text-left p-2.5 rounded-md border text-sm transition-colors ${extraClass} ${selected === null ? "hover-elevate cursor-pointer" : "cursor-default"}`}
                  >
                    <div className="flex items-start gap-2">
                      {selected !== null && i === q.correctIndex && <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />}
                      {selected !== null && i === selected && i !== q.correctIndex && <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />}
                      {(selected === null || (i !== q.correctIndex && i !== selected)) && <span className="w-4 h-4 shrink-0" />}
                      {opt}
                    </div>
                  </button>
                )
              })}
            </div>
            {selected !== null && (
              <div className="p-2.5 rounded-md bg-muted/40 text-xs text-muted-foreground">
                <span className="font-medium">Explanation: </span>{q.explanation}
              </div>
            )}
            {selected !== null && (
              <Button onClick={next} size="sm" className="w-full">
                {currentQ < questions!.length - 1 ? "Next question →" : "See results"}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

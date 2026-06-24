import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Trophy, RefreshCw, CheckCircle2, XCircle } from "lucide-react"

interface Question {
  q: string
  options: string[]
  answer: number
  explanation: string
}

const QUESTION_BANK: Question[] = [
  {
    q: "How many senators does each U.S. state have?",
    options: ["1", "2", "3", "Depends on population"],
    answer: 1,
    explanation: "Every state has exactly 2 senators, regardless of population, for a total of 100 in the Senate.",
  },
  {
    q: "What is the minimum voting age in a U.S. federal election?",
    options: ["16", "17", "18", "21"],
    answer: 2,
    explanation: "The 26th Amendment (1971) lowered the voting age to 18 for all federal, state, and local elections.",
  },
  {
    q: "How long is a U.S. Representative's term?",
    options: ["2 years", "4 years", "6 years", "8 years"],
    answer: 0,
    explanation: "Members of the House of Representatives serve 2-year terms and must run for reelection every two years.",
  },
  {
    q: "Which branch of government can declare a law unconstitutional?",
    options: ["Executive", "Legislative", "Judicial", "All three"],
    answer: 2,
    explanation: "The Judicial branch, specifically the Supreme Court, has the power of judicial review to strike down unconstitutional laws.",
  },
  {
    q: "What does a 'veto' allow the President to do?",
    options: ["Create a new law", "Reject a bill passed by Congress", "Dismiss Congress", "Appoint judges"],
    answer: 1,
    explanation: "A presidential veto rejects a bill passed by Congress. Congress can override a veto with a 2/3 majority in both chambers.",
  },
  {
    q: "What is a 'ballot initiative'?",
    options: [
      "A type of campaign ad",
      "A vote to impeach an official",
      "A law proposed directly by citizens",
      "A recount request"
    ],
    answer: 2,
    explanation: "A ballot initiative allows citizens to propose and vote on laws directly, bypassing the legislature. Available in many states.",
  },
  {
    q: "How many amendments does the U.S. Constitution currently have?",
    options: ["10", "17", "22", "27"],
    answer: 3,
    explanation: "The Constitution has 27 amendments. The first 10 are known as the Bill of Rights (ratified 1791).",
  },
  {
    q: "Which constitutional amendment abolished slavery?",
    options: ["13th", "14th", "15th", "19th"],
    answer: 0,
    explanation: "The 13th Amendment (1865) abolished slavery and involuntary servitude, except as punishment for a crime.",
  },
  {
    q: "What is a filibuster?",
    options: [
      "A type of ballot",
      "Extended Senate debate to delay a vote",
      "A presidential executive order",
      "A committee vote"
    ],
    answer: 1,
    explanation: "A filibuster is a tactic in the U.S. Senate where a senator delays or prevents a vote by speaking at length or blocking action.",
  },
  {
    q: "What is the primary purpose of the Electoral College?",
    options: [
      "Trains future senators",
      "Formally elects the President and Vice President",
      "Certifies state election results",
      "Reviews constitutional amendments"
    ],
    answer: 1,
    explanation: "The Electoral College is a body of electors who formally elect the President and Vice President after citizens cast their votes.",
  },
]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export default function CivicQuiz() {
  const [questions, setQuestions] = useState(() => shuffle(QUESTION_BANK).slice(0, 5))
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [answers, setAnswers] = useState<boolean[]>([])
  const [done, setDone] = useState(false)

  const q = questions[current]
  const score = answers.filter(Boolean).length

  const handleSelect = (idx: number) => {
    if (selected !== null) return
    setSelected(idx)
    const correct = idx === q.answer
    const newAnswers = [...answers, correct]
    setTimeout(() => {
      if (current + 1 < questions.length) {
        setCurrent(current + 1)
        setSelected(null)
        setAnswers(newAnswers)
      } else {
        setAnswers(newAnswers)
        setDone(true)
      }
    }, 1400)
  }

  const restart = () => {
    setQuestions(shuffle(QUESTION_BANK).slice(0, 5))
    setCurrent(0)
    setSelected(null)
    setAnswers([])
    setDone(false)
  }

  if (done) {
    const pct = Math.round((score / questions.length) * 100)
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Civic quiz results
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center py-4">
            <div className="text-4xl font-bold text-foreground mb-1">{score}/{questions.length}</div>
            <div className="text-muted-foreground text-sm mb-3">
              {pct >= 80 ? "Excellent civic knowledge!" : pct >= 60 ? "Good effort — keep learning!" : "Keep practicing to sharpen your civic knowledge."}
            </div>
            <Badge variant={pct >= 80 ? "default" : pct >= 60 ? "secondary" : "outline"} className="text-sm px-3">
              {pct}% correct
            </Badge>
          </div>
          <div className="space-y-2">
            {questions.map((question, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                {answers[i] ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-foreground">{question.q}</p>
                  {!answers[i] && (
                    <p className="text-xs text-muted-foreground mt-0.5">{question.explanation}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <Button onClick={restart} className="w-full gap-2">
            <RefreshCw className="h-4 w-4" />
            Take another quiz
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Civic knowledge quiz
          </div>
          <Badge variant="outline" className="text-xs">{current + 1} of {questions.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="font-medium text-base">{q.q}</p>
        <div className="space-y-2">
          {q.options.map((opt, idx) => {
            let variant: "outline" | "default" | "secondary" = "outline"
            let extra = ""
            if (selected !== null) {
              if (idx === q.answer) extra = "border-green-500 bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-300"
              else if (idx === selected && selected !== q.answer) extra = "border-destructive bg-destructive/10 text-destructive"
            }
            return (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                disabled={selected !== null}
                className={[
                  "w-full text-left px-4 py-3 rounded-md border text-sm transition-colors",
                  selected === null ? "hover-elevate cursor-pointer" : "cursor-default",
                  extra || "border-border bg-background hover:bg-muted/50",
                ].join(" ")}
                data-testid={`quiz-option-${idx}`}
              >
                {opt}
              </button>
            )
          })}
        </div>
        {selected !== null && (
          <div className={`p-3 rounded-md text-sm ${selected === q.answer ? "bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-300" : "bg-muted text-muted-foreground"}`}>
            {q.explanation}
          </div>
        )}
        <div className="flex gap-1">
          {questions.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full ${i < answers.length ? (answers[i] ? "bg-green-500" : "bg-destructive") : i === current ? "bg-primary" : "bg-muted"}`}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

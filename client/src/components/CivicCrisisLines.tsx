import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, LifeBuoy, Sparkles, PhoneCall, ExternalLink, MessageSquare } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CrisisLine {
  name: string
  type: "suicide" | "domestic-violence" | "sexual-assault" | "substance" | "mental-health" | "youth" | "veteran" | "lgbtq" | "general"
  description: string
  phone: string
  textOption?: string
  chatUrl?: string
  available: string
  local?: boolean
}

interface CivicCrisisLinesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  suicide: "border-[#B31942] text-[#B31942]",
  "domestic-violence": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "sexual-assault": "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  substance: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "mental-health": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  youth: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  veteran: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  lgbtq: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  general: "border-muted-foreground text-muted-foreground",
}

export default function CivicCrisisLines({ location, language = "en" }: CivicCrisisLinesProps) {
  const [lines, setLines] = useState<CrisisLine[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/crisis-lines", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setLines(data.lines || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load crisis resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-[#B31942]" />
            Crisis & mental health lines
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (lines) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!lines && !mutation.isPending ? "View resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && lines && (
        <CardContent>
          <div className="p-2 rounded-md bg-[#B31942]/5 border border-[#B31942]/20 mb-3">
            <p className="text-xs font-semibold text-[#B31942]">If you or someone is in immediate danger, call 911</p>
          </div>
          {lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 988 (Suicide & Crisis Lifeline) or text HOME to 741741 (Crisis Text Line).</p>
          ) : (
            <div className="space-y-3">
              {lines.map((l, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{l.name}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[l.type]}`}>{l.type.replace(/-/g, " ")}</Badge>
                      {l.local && <Badge variant="secondary" className="text-xs">Local</Badge>}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{l.description}</p>
                  <p className="text-xs text-muted-foreground">{l.available}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <a href={`tel:${l.phone}`} className="flex items-center gap-1 text-[#B31942] font-medium hover:underline">
                      <PhoneCall className="h-3 w-3" />{l.phone}
                    </a>
                    {l.textOption && (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <MessageSquare className="h-3 w-3" />Text: {l.textOption}
                      </span>
                    )}
                    {l.chatUrl && (
                      <a href={l.chatUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Chat online
                      </a>
                    )}
                  </div>
                  {i < lines.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

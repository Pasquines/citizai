import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PenLine, Copy, CheckCheck } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

const LETTER_TYPES = [
  { value: "official-letter", label: "Letter to elected official" },
  { value: "public-comment", label: "Public comment on proposed rule" },
  { value: "city-council", label: "City council public comment" },
  { value: "petition-support", label: "Petition statement of support" },
  { value: "foia-request", label: "FOIA records request" },
  { value: "complaint-letter", label: "Government complaint letter" },
]

export default function CivicWritingAssistant() {
  const [topic, setTopic] = useState("")
  const [letterType, setLetterType] = useState("")
  const [result, setResult] = useState("")
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/writing-help", { topic, letterType })
      return res.json()
    },
    onSuccess: (data) => {
      setResult(data.draft || "")
    },
    onError: () => toast({ title: "Could not generate draft", variant: "destructive" }),
  })

  const handleCopy = async () => {
    await navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <PenLine className="h-5 w-5 text-[#0A3161]" />
          Civic writing assistant
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Select value={letterType} onValueChange={setLetterType}>
          <SelectTrigger>
            <SelectValue placeholder="Select document type..." />
          </SelectTrigger>
          <SelectContent>
            {LETTER_TYPES.map(t => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Textarea
          placeholder="Describe your issue or topic (e.g. 'oppose the proposed rezoning of Oak Park from residential to commercial')"
          value={topic}
          onChange={e => setTopic(e.target.value)}
          className="resize-none text-sm"
          rows={3}
        />

        <Button
          onClick={() => mutation.mutate()}
          disabled={!topic.trim() || !letterType || mutation.isPending}
          className="w-full"
        >
          {mutation.isPending ? (
            <><Loader2 className="h-4 w-4 animate-spin mr-2" />Generating draft...</>
          ) : (
            "Generate draft"
          )}
        </Button>

        {result && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Draft</p>
              <Button variant="ghost" size="sm" onClick={handleCopy}>
                {copied ? <CheckCheck className="h-4 w-4 mr-1 text-green-600" /> : <Copy className="h-4 w-4 mr-1" />}
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <div className="p-3 rounded-md bg-muted/40 text-sm whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
              {result}
            </div>
            <p className="text-xs text-muted-foreground">Review and personalize before sending. Add your name, address, and date.</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

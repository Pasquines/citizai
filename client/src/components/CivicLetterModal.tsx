import { useState } from "react"
import { AiOffNote, useAiOff } from "@/lib/ai-off"
import { useMutation } from "@tanstack/react-query"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Copy, CheckCheck, Mail, Wand2, RefreshCw, ExternalLink } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { letterRequest } from "@/lib/assistant-prompts"
import { useToast } from "@/hooks/use-toast"

interface CivicLetterModalProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  defaultOfficialName?: string
  userLanguage?: string
  openOwnAI?: (request: string, mode?: "answer" | "write") => void
  ownAIName?: string
}

const ISSUE_TYPES = [
  "Public safety",
  "Education funding",
  "Healthcare access",
  "Housing & affordability",
  "Environment & climate",
  "Infrastructure & roads",
  "Immigration",
  "Economic development",
  "Voting rights",
  "Tax policy",
  "Social services",
  "Other",
]

const TONES = [
  { value: "formal", label: "Formal" },
  { value: "concerned", label: "Concerned" },
  { value: "urgent", label: "Urgent" },
  { value: "appreciative", label: "Appreciative" },
  { value: "persuasive", label: "Persuasive" },
]

export default function CivicLetterModal({ open, onOpenChange, defaultOfficialName = "", userLanguage, openOwnAI, ownAIName }: CivicLetterModalProps) {
  const aiOff = useAiOff()
  const { toast } = useToast()
  const [officialName, setOfficialName] = useState(defaultOfficialName)
  const [issueType, setIssueType] = useState("")
  const [userContext, setUserContext] = useState("")
  const [tone, setTone] = useState("formal")
  const [letter, setLetter] = useState("")
  const [copied, setCopied] = useState(false)

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/generate-letter", {
        officialName,
        issueType,
        userContext,
        tone,
        language: userLanguage || "en",
      })
      return res.json()
    },
    onSuccess: (data) => {
      setLetter(data.letter || "")
    },
    onMutate: () => {
      setLetter("")
    },
    onError: () => {
      toast({ title: "Could not generate letter", variant: "destructive" })
    },
  })

  const handleCopy = () => {
    navigator.clipboard.writeText(letter)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast({ title: "Letter copied to clipboard" })
  }

  const handleEmail = () => {
    const subject = encodeURIComponent(`Constituent letter: ${issueType}`)
    const body = encodeURIComponent(letter)
    window.open(`mailto:?subject=${subject}&body=${body}`)
  }

  const canGenerate = issueType.trim().length > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#0A3161]" />
            Civic letter generator
          </DialogTitle>
        </DialogHeader>
        {aiOff ? <AiOffNote spanish={userLanguage === "es"} /> : (<>

        <div className="space-y-4 pt-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Official name (optional)</Label>
              <Input
                placeholder="e.g. Senator Jane Smith"
                value={officialName}
                onChange={(e) => setOfficialName(e.target.value)}
                data-testid="input-official-name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Issue topic <span className="text-destructive">*</span></Label>
              <Select value={issueType} onValueChange={setIssueType}>
                <SelectTrigger data-testid="select-issue-type">
                  <SelectValue placeholder="Select an issue…" />
                </SelectTrigger>
                <SelectContent>
                  {ISSUE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Your specific concern or ask (optional)</Label>
            <Textarea
              placeholder="Describe what you want your representative to do or know. The more context you give, the more personalized the letter."
              value={userContext}
              onChange={(e) => setUserContext(e.target.value)}
              className="min-h-[80px]"
              data-testid="textarea-user-context"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Letter tone</Label>
            <div className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTone(t.value)}
                  className={[
                    "px-3 py-1.5 rounded-md text-xs font-medium border transition-colors",
                    tone === t.value
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover-elevate",
                  ].join(" ")}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {openOwnAI ? (
            <Button
              onClick={() => openOwnAI(letterRequest({ official: officialName, issue: issueType, context: userContext, tone }, userLanguage === "es"), "write")}
              disabled={!(canGenerate)}
              className="w-full gap-2"
              data-testid="button-generate-letter-own-ai"
            >
              {userLanguage === "es" ? `Abrir en ${ownAIName}` : `Open in ${ownAIName}`}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">{userLanguage === "es" ? "(se abre en una pestaña nueva)" : "(opens in a new tab)"}</span>
            </Button>
          ) : (
          <Button
            onClick={() => generateMutation.mutate()}
            disabled={!canGenerate || generateMutation.isPending}
            className="w-full gap-2"
            data-testid="button-generate-letter"
          >
            {generateMutation.isPending ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : letter ? (
              <>
                <RefreshCw className="h-4 w-4" />
                Regenerate letter
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" />
                Generate letter with AI
              </>
            )}
          </Button>
          )}

          {generateMutation.isPending && (
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          )}
          {generateMutation.isError && (
            <div className="space-y-2" role="alert">
              <p className="text-sm text-destructive">
                Couldn't generate a reliable answer. Please try again.
              </p>
              <Button variant="outline" size="sm" onClick={() => generateMutation.mutate()}>
                Try again
              </Button>
            </div>
          )}

          {letter && !generateMutation.isPending && (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">AI-generated</Badge>
                  <span className="text-xs text-muted-foreground">Review and personalize before sending</span>
                </div>
              </div>
              <Textarea
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
                className="min-h-[280px] font-mono text-sm"
                data-testid="textarea-generated-letter"
              />
              <div className="flex gap-2 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={handleCopy}
                  data-testid="button-copy-letter"
                >
                  {copied ? <CheckCheck className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied!" : "Copy to clipboard"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={handleEmail}
                  data-testid="button-email-letter"
                >
                  <Mail className="h-4 w-4" />
                  Open in email
                </Button>
              </div>
            </div>
          )}
        </div>
        </>)}
      </DialogContent>
    </Dialog>
  )
}

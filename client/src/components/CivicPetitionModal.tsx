import { useState } from "react"
import { AiOffNote, useAiOff } from "@/lib/ai-off"
import { useMutation } from "@tanstack/react-query"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Copy, CheckCheck, FileText, Wand2, RefreshCw, Share2, Twitter, ExternalLink } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { petitionRequest } from "@/lib/assistant-prompts"
import { useToast } from "@/hooks/use-toast"

interface CivicPetitionModalProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  userLanguage?: string
  openOwnAI?: (request: string, mode?: "answer" | "write") => void
  ownAIName?: string
}

export default function CivicPetitionModal({ open, onOpenChange, userLanguage, openOwnAI, ownAIName }: CivicPetitionModalProps) {
  const aiOff = useAiOff()
  const { toast } = useToast()
  const [issue, setIssue] = useState("")
  const [goal, setGoal] = useState("")
  const [petition, setPetition] = useState<{ title: string; body: string; callToAction: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/generate-petition", {
        issue,
        goal,
        language: userLanguage || "en",
      })
      return res.json()
    },
    onSuccess: (data) => setPetition(data),
    onMutate: () => setPetition(null),
    onError: () => toast({ title: "Could not generate petition", variant: "destructive" }),
  })

  const fullText = petition ? `${petition.title}\n\n${petition.body}\n\n${petition.callToAction}` : ""

  const handleCopy = () => {
    navigator.clipboard.writeText(fullText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast({ title: "Petition copied to clipboard" })
  }

  const handleShare = () => {
    if (navigator.share && petition) {
      navigator.share({ title: petition.title, text: fullText })
    } else {
      handleCopy()
    }
  }

  const handleTweet = () => {
    if (!petition) return
    const tweet = encodeURIComponent(`${petition.title} ${petition.callToAction} #CivicAction`)
    window.open(`https://twitter.com/intent/tweet?text=${tweet}`, "_blank")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-[#0A3161]" />
            Civic petition starter
          </DialogTitle>
        </DialogHeader>
        {aiOff ? <AiOffNote spanish={userLanguage === "es"} /> : (<>

        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label>What is the issue? <span className="text-destructive">*</span></Label>
            <Textarea
              placeholder="e.g. The city has not repaired the potholes on Main Street for over a year, making it dangerous for drivers and cyclists."
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              className="min-h-[80px]"
              data-testid="textarea-petition-issue"
            />
          </div>

          <div className="space-y-1.5">
            <Label>What is your goal? (optional)</Label>
            <Input
              placeholder="e.g. Ask the city to repair Main Street by end of quarter"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              data-testid="input-petition-goal"
            />
          </div>

          {openOwnAI ? (
            <Button
              onClick={() => openOwnAI(petitionRequest({ issue, goal }, userLanguage === "es"), "write")}
              disabled={!(issue.trim())}
              className="w-full gap-2"
              data-testid="button-generate-petition-own-ai"
            >
              {userLanguage === "es" ? `Abrir en ${ownAIName}` : `Open in ${ownAIName}`}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">{userLanguage === "es" ? "(se abre en una pestaña nueva)" : "(opens in a new tab)"}</span>
            </Button>
          ) : (
          <Button
            onClick={() => generateMutation.mutate()}
            disabled={!issue.trim() || generateMutation.isPending}
            className="w-full gap-2"
            data-testid="button-generate-petition"
          >
            {generateMutation.isPending ? (
              <><RefreshCw className="h-4 w-4 animate-spin" /> Generating…</>
            ) : petition ? (
              <><RefreshCw className="h-4 w-4" /> Regenerate</>
            ) : (
              <><Wand2 className="h-4 w-4" /> Generate petition with AI</>
            )}
          </Button>
          )}

          {generateMutation.isPending && (
            <div className="space-y-2">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-full" />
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

          {petition && !generateMutation.isPending && (
            <div className="space-y-3 border rounded-md p-4 bg-muted/30">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="outline" className="text-xs">AI-generated draft</Badge>
                <span className="text-xs text-muted-foreground">Edit before sharing</span>
              </div>
              <h3 className="font-semibold text-base">{petition.title}</h3>
              <Textarea
                value={petition.body}
                onChange={(e) => setPetition({ ...petition, body: e.target.value })}
                className="min-h-[160px] text-sm"
                data-testid="textarea-petition-body"
              />
              <div className="p-3 rounded-md bg-primary/10 border border-primary/20">
                <p className="text-sm font-medium text-primary">{petition.callToAction}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="gap-2" onClick={handleCopy}>
                  {copied ? <CheckCheck className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied!" : "Copy"}
                </Button>
                <Button variant="outline" size="sm" className="gap-2" onClick={handleShare}>
                  <Share2 className="h-4 w-4" />
                  Share
                </Button>
                <Button variant="outline" size="sm" className="gap-2" onClick={handleTweet}>
                  <Twitter className="h-4 w-4" />
                  Post on X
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

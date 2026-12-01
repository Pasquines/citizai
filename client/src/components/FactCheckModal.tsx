import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ShieldCheck, ExternalLink, AlertCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { apiRequest } from "@/lib/queryClient"
import { factCheckRequest } from "@/lib/assistant-prompts"
import { factCheckResponseSchema } from "@/lib/aiResponse"

interface FactCheckModalProps {
  isOpen: boolean
  onClose: () => void
  spanish?: boolean
  openOwnAI?: (request: string, mode?: "answer" | "write") => void
  ownAIName?: string
}

const verdictConfig: Record<string, { label: string; className: string }> = {
  "TRUE":         { label: "True",           className: "bg-green-600 text-white hover:bg-green-600" },
  "MOSTLY TRUE":  { label: "Mostly True",    className: "bg-emerald-500 text-white hover:bg-emerald-500" },
  "MOSTLY FALSE": { label: "Mostly False",   className: "bg-orange-500 text-white hover:bg-orange-500" },
  "FALSE":        { label: "False",          className: "bg-red-600 text-white hover:bg-red-600" },
  "UNVERIFIABLE": { label: "Unverifiable",   className: "bg-gray-500 text-white hover:bg-gray-500" },
}

export default function FactCheckModal({ isOpen, onClose, spanish = false, openOwnAI, ownAIName }: FactCheckModalProps) {
  const [claim, setClaim] = useState("")
  const [result, setResult] = useState<{ verdict: string; explanation: string; sources: string[] } | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(false)
  const { toast } = useToast()

  const handleCheck = async () => {
    if (!claim.trim()) return
    setIsLoading(true)
    setResult(null)
    setError(false)
    try {
      const res = await apiRequest("POST", "/api/civic/fact-check", { claim: claim.trim() })
      const parsed = factCheckResponseSchema.safeParse(await res.json())
      if (!parsed.success) throw new Error("Incomplete fact-check response")
      setResult(parsed.data)
    } catch {
      setError(true)
      toast({ title: "Fact-check failed", description: "Try again in a moment.", variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setClaim("")
    setResult(null)
    setError(false)
    onClose()
  }

  const cfg = result ? (verdictConfig[result.verdict] ?? verdictConfig["UNVERIFIABLE"]) : null

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose() }}>
      <DialogContent className="max-w-lg" data-testid="modal-fact-check">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0A3161]" />
            Civic fact-check
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Textarea
              placeholder="Enter a claim about government, law, voting, or civic life to fact-check…"
              value={claim}
              onChange={(e) => setClaim(e.target.value)}
              rows={3}
              data-testid="textarea-fact-claim"
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleCheck() }}
            />
            <p className="text-xs text-muted-foreground">Tip: Press Cmd+Enter to check.</p>
          </div>

          {openOwnAI ? (
            <Button
              onClick={() => openOwnAI(factCheckRequest(claim, spanish), "answer")}
              disabled={!(claim.trim())}
              className="w-full gap-2"
              data-testid="button-fact-check-own-ai"
            >
              {spanish ? `Abrir en ${ownAIName}` : `Open in ${ownAIName}`}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">{spanish ? "(se abre en una pestaña nueva)" : "(opens in a new tab)"}</span>
            </Button>
          ) : (
          <Button
            onClick={handleCheck}
            disabled={!claim.trim() || isLoading}
            className="w-full"
            data-testid="button-fact-check"
          >
            {isLoading ? "Checking…" : "Check this claim"}
          </Button>
          )}

          {isLoading && (
            <div className="space-y-3 pt-2">
              <Skeleton className="h-8 w-32 rounded-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive" role="alert">
              <p>Couldn't generate a reliable answer. Please try again.</p>
              <Button variant="outline" size="sm" onClick={handleCheck} data-testid="button-fact-check-retry">
                Try again
              </Button>
            </div>
          )}

          {result && cfg && (
            <div className="space-y-3 border rounded-md p-4 bg-muted/30">
              <div className="flex items-center gap-2">
                <Badge className={cfg.className}>{cfg.label}</Badge>
                <span className="text-xs text-muted-foreground">AI-assisted, nonpartisan</span>
              </div>

              <p className="text-sm">{result.explanation}</p>

              {result.sources.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Sources</p>
                  <ul className="space-y-0.5">
                    {result.sources.map((src, i) => (
                      <li key={i} className="text-xs">
                        {src.startsWith("http") ? (
                          <a
                            href={src}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-primary underline-offset-2 hover:underline"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            {src}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">{src}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-start gap-2 text-xs text-muted-foreground border-t pt-3">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>This is AI-generated and may contain errors. Always verify important civic claims with official sources.</span>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

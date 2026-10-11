import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { HelpCircle, Copy, ExternalLink } from "lucide-react"
import { useState } from "react"
import { cleanArticleText } from "@shared/feed-quality"
import { homeText, useInterfaceLanguage } from "@/lib/interface-language"

interface SummaryModalProps {
  isOpen: boolean
  onClose: () => void
  article?: {
    id: string
    title: string
    url: string
  }
  summary?: string
  isLoading?: boolean
}

export default function SummaryModal({ isOpen, onClose, article, summary, isLoading }: SummaryModalProps) {
  const [copied, setCopied] = useState(false)
  const language = useInterfaceLanguage()

  const handleCopy = async () => {
    if (summary) {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent closeLabel={homeText("close", language)} className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="modal-summary">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-left">
            <HelpCircle className="h-5 w-5 text-primary" />
            {homeText("impactHeading", language)}
          </DialogTitle>
          <DialogDescription className="sr-only">{homeText("impactDescription", language)}</DialogDescription>
        </DialogHeader>
        
        {article && (
          <div className="mb-4">
            <h3 className="font-medium text-foreground mb-2" data-testid="text-article-title">
              {cleanArticleText(article.title)}
            </h3>
            <Button
              variant="outline"
              size="sm"
              asChild
              data-testid="link-original-article"
            >
              <a href={article.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" />
                {homeText("readFullArticle", language)}
              </a>
            </Button>
          </div>
        )}
        
        <div className="border-t pt-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-3 text-muted-foreground">{homeText("analyzingImpact", language)}</span>
            </div>
          ) : summary ? (
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4">
                <p className="text-foreground leading-relaxed" data-testid="text-summary">
                  {summary}
                </p>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopy}
                  data-testid="button-copy-summary"
                >
                  <Copy className="h-4 w-4 mr-2" />
                  {copied ? homeText("copied", language) : homeText("copy", language)}
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">{homeText("noImpactAnalysis", language)}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
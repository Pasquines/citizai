import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { HelpCircle, Bookmark, ExternalLink, Zap } from "lucide-react"
import { formatDistanceToNow } from "date-fns"

interface ArticleCardProps {
  article: {
    id: string
    title: string
    summary: string
    source: string
    publishedAt: Date
    url: string
    matchedInterests?: string[]
  }
  onSummarize?: (articleId: string) => void
  onReadLater?: (articleId: string) => void
  onMakeAction?: (articleId: string) => void
}

export default function ArticleCard({ article, onSummarize, onReadLater, onMakeAction }: ArticleCardProps) {
  return (
    <Card className="hover-elevate" data-testid={`card-article-${article.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-foreground leading-tight line-clamp-2">
            {article.title}
          </h3>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onReadLater?.(article.id)}
              data-testid={`button-read-later-${article.id}`}
              title="Save to read later"
            >
              <Bookmark className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onMakeAction?.(article.id)}
              data-testid={`button-make-action-${article.id}`}
              title="Take action on this issue"
            >
              <Zap className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="mt-3">
          <Button
            variant="default"
            size="sm"
            onClick={() => onSummarize?.(article.id)}
            data-testid={`button-impact-${article.id}`}
            className="w-full font-medium"
          >
            <HelpCircle className="h-4 w-4 mr-2" />
            HOW DOES THIS IMPACT ME?
          </Button>
        </div>
        
        {article.matchedInterests && article.matchedInterests.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {article.matchedInterests.map((interest) => (
              <Badge key={interest} variant="secondary" className="text-xs">
                {interest}
              </Badge>
            ))}
          </div>
        )}
      </CardHeader>
      
      <CardContent className="pt-0">
        <p className="text-muted-foreground text-sm line-clamp-3 mb-4">
          {article.summary}
        </p>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span data-testid={`text-source-${article.id}`}>
            {article.source}
          </span>
          <div className="flex items-center gap-3">
            <span data-testid={`text-time-${article.id}`}>
              {formatDistanceToNow(article.publishedAt, { addSuffix: true })}
            </span>
            <Button
              variant="ghost"
              size="sm"
              asChild
              data-testid={`link-article-${article.id}`}
            >
              <a href={article.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3" />
              </a>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
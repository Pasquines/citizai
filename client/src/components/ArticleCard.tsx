import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Bookmark, ExternalLink, Share2, BellPlus, Calendar, Mail, Link, Check, Languages } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { useState } from "react"
import { useToast } from "@/hooks/use-toast"

interface ArticleCardProps {
  article: {
    id: string
    title: string
    summary: string
    source: string
    publishedAt: Date
    url: string
    matchedInterests?: string[]
    eventDate?: Date
  }
  onSummarize?: (articleId: string) => void
  onReadLater?: (articleId: string) => void
  onFollow?: (articleId: string) => void
  isReadLater?: boolean
  isFollowing?: boolean
  userLanguage?: string
}

const SPANISH_SOURCES = ['pasquines', 'dialogo_upr', 'teleonce', 'sin_comillas', 'wapa_noticentro', 'periodismo_investigativo', 'municipio_san_juan']

function detectArticleLanguage(source: string, title: string): 'es' | 'en' | 'unknown' {
  const lowerSource = source.toLowerCase().replace(/\s+/g, '_')
  if (SPANISH_SOURCES.some(s => lowerSource.includes(s) || s.includes(lowerSource))) {
    return 'es'
  }
  const spanishIndicators = /[áéíóúñ¿¡]/i
  if (spanishIndicators.test(title)) {
    return 'es'
  }
  return 'en'
}

function getTranslatedUrl(articleUrl: string, targetLang: string): string {
  const encodedUrl = encodeURIComponent(articleUrl)
  return `https://translate.google.com/translate?sl=auto&tl=${targetLang}&u=${encodedUrl}`
}

export default function ArticleCard({ article, onSummarize, onReadLater, onFollow, isReadLater, isFollowing, userLanguage }: ArticleCardProps) {
  const { toast } = useToast()
  const [linkCopied, setLinkCopied] = useState(false)
  const [isTranslating, setIsTranslating] = useState(false)
  const [translatedContent, setTranslatedContent] = useState<{title: string, summary: string} | null>(null)
  const [showOriginal, setShowOriginal] = useState(true)
  
  const articleLang = detectArticleLanguage(article.source, article.title)
  const needsTranslation = userLanguage && articleLang !== 'unknown' && articleLang !== userLanguage
  
  const getArticleUrl = () => {
    if (needsTranslation) {
      return getTranslatedUrl(article.url, userLanguage)
    }
    return article.url
  }

  const shareArticle = (platform: string) => {
    const url = encodeURIComponent(article.url)
    const title = encodeURIComponent(article.title)
    
    let shareUrl = ""
    
    switch (platform) {
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?text=${title}&url=${url}`
        break
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`
        break
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}&title=${title}`
        break
      case "bluesky":
        shareUrl = `https://bsky.app/intent/compose?text=${title}%20${url}`
        break
      case "email":
        shareUrl = `mailto:?subject=${title}&body=Check out this article: ${url}`
        window.location.href = shareUrl
        return
      default:
        return
    }
    
    window.open(shareUrl, "_blank", "noopener,noreferrer")
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(article.url)
      setLinkCopied(true)
      toast({
        title: "Link copied",
        description: "Article link copied to clipboard",
      })
      setTimeout(() => setLinkCopied(false), 2000)
    } catch (err) {
      toast({
        title: "Failed to copy",
        description: "Could not copy link to clipboard",
        variant: "destructive"
      })
    }
  }

  const translateArticle = async (targetLang: string) => {
    if (isTranslating) return
    
    setIsTranslating(true)
    
    try {
      // Translate title and summary
      const [titleRes, summaryRes] = await Promise.all([
        fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            text: article.title, 
            targetLanguage: targetLang 
          })
        }),
        fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            text: article.summary, 
            targetLanguage: targetLang 
          })
        })
      ])
      
      if (!titleRes.ok || !summaryRes.ok) {
        throw new Error('Translation failed')
      }
      
      const titleData = await titleRes.json()
      const summaryData = await summaryRes.json()
      
      setTranslatedContent({
        title: titleData.translation,
        summary: summaryData.translation
      })
      setShowOriginal(false)
      
      toast({
        title: "Translated",
        description: `Article translated to ${targetLang === 'en' ? 'English' : 'Spanish'}`,
      })
    } catch (err) {
      toast({
        title: "Translation failed",
        description: "Could not translate the article",
        variant: "destructive"
      })
    } finally {
      setIsTranslating(false)
    }
  }

  const addToCalendar = () => {
    if (!article.eventDate) return

    const eventStart = new Date(article.eventDate)
    const eventEnd = new Date(eventStart.getTime() + 60 * 60 * 1000) // 1 hour duration

    const formatDate = (date: Date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
    }

    // Escape text per RFC 5545: escape backslash, comma, semicolon, and newlines
    const escapeICSText = (text: string) => {
      return text
        .replace(/\\/g, '\\\\')  // Escape backslashes first
        .replace(/,/g, '\\,')    // Escape commas
        .replace(/;/g, '\\;')    // Escape semicolons
        .replace(/\n/g, '\\n')   // Escape newlines
    }

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Citizai//Civic Calendar//EN',
      'BEGIN:VEVENT',
      `UID:${article.id}@citizai.app`,
      `DTSTAMP:${formatDate(new Date())}`,
      `DTSTART:${formatDate(eventStart)}`,
      `DTEND:${formatDate(eventEnd)}`,
      `SUMMARY:${escapeICSText(article.title)}`,
      `DESCRIPTION:${escapeICSText(article.summary)}`,
      `URL:${article.url}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n')

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${article.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.ics`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)
  }

  const openArticle = () => {
    window.open(getArticleUrl(), "_blank", "noopener,noreferrer")
  }

  return (
    <Card 
      className="hover-elevate cursor-pointer" 
      data-testid={`card-article-${article.id}`}
      onClick={openArticle}
    >
      <CardHeader className="pb-3 flex flex-col space-y-3">
        {/* Title at the top with full width */}
        <h3 className="font-semibold text-foreground leading-tight line-clamp-3 order-1">
          {!showOriginal && translatedContent ? translatedContent.title : article.title}
          {!showOriginal && <Badge variant="secondary" className="ml-2 text-xs">Translated</Badge>}
        </h3>
        
        {/* Action buttons below title */}
        <div className="flex flex-wrap gap-2 order-2" onClick={(e) => e.stopPropagation()}>
          <Button
            variant={isReadLater ? "default" : "outline"}
            size="sm"
            onClick={(e) => { e.stopPropagation(); onReadLater?.(article.id); }}
            data-testid={`button-read-later-${article.id}`}
            title={isReadLater ? "Remove from read later" : "Save to read later"}
          >
            <Bookmark className={`h-4 w-4 ${isReadLater ? 'fill-current' : ''}`} />
          </Button>
          <Button
            variant={isFollowing ? "default" : "outline"}
            size="sm"
            onClick={(e) => { e.stopPropagation(); onFollow?.(article.id); }}
            data-testid={`button-follow-${article.id}`}
            title={isFollowing ? "Following" : "Follow for updates"}
          >
            <BellPlus className={`h-4 w-4 ${isFollowing ? 'fill-current' : ''}`} />
          </Button>
          {article.eventDate && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => { e.stopPropagation(); addToCalendar(); }}
              data-testid={`button-calendar-${article.id}`}
              title="Add to calendar"
            >
              <Calendar className="h-4 w-4" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant={!showOriginal ? "default" : "outline"}
                size="sm"
                onClick={(e) => e.stopPropagation()}
                disabled={isTranslating}
                data-testid={`button-translate-${article.id}`}
                title="Translate article"
              >
                <Languages className={`h-4 w-4 ${isTranslating ? 'animate-pulse' : ''}`} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onClick={() => translateArticle("en")} data-testid={`translate-en-${article.id}`}>
                Translate to English
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => translateArticle("es")} data-testid={`translate-es-${article.id}`}>
                Traducir al Español
              </DropdownMenuItem>
              {!showOriginal && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setShowOriginal(true)} data-testid={`translate-original-${article.id}`}>
                    Show Original
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => e.stopPropagation()}
                data-testid={`button-share-${article.id}`}
                title="Share article"
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onClick={() => copyLink()} data-testid={`share-copy-${article.id}`}>
                {linkCopied ? <Check className="h-4 w-4 mr-2" /> : <Link className="h-4 w-4 mr-2" />}
                {linkCopied ? "Copied!" : "Copy Link"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => shareArticle("email")} data-testid={`share-email-${article.id}`}>
                <Mail className="h-4 w-4 mr-2" />
                Email
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => shareArticle("twitter")} data-testid={`share-twitter-${article.id}`}>
                Share on Twitter
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => shareArticle("bluesky")} data-testid={`share-bluesky-${article.id}`}>
                Share on Bluesky
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => shareArticle("facebook")} data-testid={`share-facebook-${article.id}`}>
                Share on Facebook
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => shareArticle("linkedin")} data-testid={`share-linkedin-${article.id}`}>
                Share on LinkedIn
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => { e.stopPropagation(); onSummarize?.(article.id); }}
            data-testid={`button-impact-${article.id}`}
            className="text-xs border-primary hover:bg-primary hover:text-primary-foreground"
          >
            HOW DOES THIS IMPACT ME?
          </Button>
        </div>
        
        {/* Labels/badges below buttons */}
        {article.matchedInterests && article.matchedInterests.length > 0 && (
          <div className="flex flex-wrap gap-1 order-3">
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
          {!showOriginal && translatedContent ? translatedContent.summary : article.summary}
        </p>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
          <span data-testid={`text-source-${article.id}`}>
            {article.source}
          </span>
          <span data-testid={`text-time-${article.id}`}>
            {formatDistanceToNow(article.publishedAt, { addSuffix: true })}
          </span>
        </div>
        
        <Button
          variant="default"
          className="w-full"
          onClick={(e) => { e.stopPropagation(); openArticle(); }}
          data-testid={`button-read-article-${article.id}`}
        >
          <ExternalLink className="h-4 w-4 mr-2" />
          READ ARTICLE
        </Button>
      </CardContent>
    </Card>
  )
}
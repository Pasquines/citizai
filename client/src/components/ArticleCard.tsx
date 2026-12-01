import { useState } from "react"
import { formatDistanceToNow } from "date-fns"
import { enUS, es } from "date-fns/locale"
import { Bookmark, Share2, BellPlus, Calendar, Mail, Link as LinkIcon, Check, Languages, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useToast } from "@/hooks/use-toast"
import { cleanArticleText, articleSnippet } from "@shared/feed-quality"
import { TopicBadges } from "./TopicBadges"
import { resolveArticleSource } from "@/lib/article-source"
import { SourceFavicon } from "./SourceFavicon"
import { homeText, useInterfaceLanguage } from "@/lib/interface-language"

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
    language?: string
  }
  onSummarize?: (articleId: string) => void
  onReadLater?: (articleId: string) => void
  onFollow?: (articleId: string) => void
  isReadLater?: boolean
  isFollowing?: boolean
  userLanguage?: string
  /** The reader's own assistant, when AI buttons open it instead of Citizai's. */
  ownAIName?: string
}

function getTranslatedUrl(articleUrl: string, targetLang: string): string {
  return `https://translate.google.com/translate?js=n&sl=auto&tl=${targetLang}&u=${encodeURIComponent(articleUrl)}`
}

export default function ArticleCard({
  article,
  onSummarize,
  onReadLater,
  onFollow,
  isReadLater,
  isFollowing,
  userLanguage,
  ownAIName,
}: ArticleCardProps) {
  const { toast } = useToast()
  const language = useInterfaceLanguage()
  const [linkCopied, setLinkCopied] = useState(false)
  const title = cleanArticleText(article.title)
  const { url: articleUrl, source } = resolveArticleSource(article.url, cleanArticleText(article.source))
  const snippet = articleSnippet(article.summary, 260)
  const articleLang = article.language || "unknown"
  const needsTranslation = !!userLanguage && articleLang !== "unknown" && articleLang !== userLanguage
  const publishedAt = new Date(article.publishedAt)
  const hasValidDate = Number.isFinite(publishedAt.getTime())

  const nativeShare = async () => {
    if (!navigator.share) return false
    try {
      await navigator.share({ title, text: articleSnippet(article.summary, 150), url: articleUrl })
      return true
    } catch {
      return true
    }
  }

  const shareArticle = (platform: string) => {
    const url = encodeURIComponent(articleUrl)
    const encodedTitle = encodeURIComponent(title)
    const destinations: Record<string, string> = {
      twitter: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${url}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}&title=${encodedTitle}`,
      bluesky: `https://bsky.app/intent/compose?text=${encodedTitle}%20${url}`,
    }
    const destination = destinations[platform]
    if (destination) window.open(destination, "_blank", "noopener,noreferrer")
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(articleUrl)
      setLinkCopied(true)
      toast({
        title: homeText("linkCopied", language),
        description: homeText("articleLinkCopied", language),
      })
      window.setTimeout(() => setLinkCopied(false), 2000)
    } catch {
      toast({
        title: homeText("copyFailed", language),
        description: homeText("couldNotCopy", language),
        variant: "destructive",
      })
    }
  }

  const addToCalendar = () => {
    if (!article.eventDate) return
    const eventStart = new Date(article.eventDate)
    const eventEnd = new Date(eventStart.getTime() + 60 * 60 * 1000)
    const formatDate = (date: Date) => date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z"
    const escapeICSText = (text: string) =>
      text.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n")
    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Citizai//Civic Calendar//EN",
      "BEGIN:VEVENT",
      `UID:${article.id}@citizai.app`,
      `DTSTAMP:${formatDate(new Date())}`,
      `DTSTART:${formatDate(eventStart)}`,
      `DTEND:${formatDate(eventEnd)}`,
      `SUMMARY:${escapeICSText(title)}`,
      `DESCRIPTION:${escapeICSText(snippet)}`,
      `URL:${articleUrl}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n")
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" })
    const downloadLink = document.createElement("a")
    downloadLink.href = URL.createObjectURL(blob)
    downloadLink.download = `${title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.ics`
    document.body.appendChild(downloadLink)
    downloadLink.click()
    document.body.removeChild(downloadLink)
    URL.revokeObjectURL(downloadLink.href)
  }

  return (
    <Card data-testid={`card-article-${article.id}`} className="overflow-hidden">
      <CardHeader className="space-y-3 pb-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-base font-semibold leading-snug tracking-[-0.015em] text-foreground sm:text-lg">
            <a
              href={articleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="citizai-wipe-link rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid={`link-article-title-${article.id}`}
            >
              {title}
            </a>
          </h3>
          <div className="mt-0.5 flex max-w-[38%] shrink-0 flex-col items-end gap-1">
            <a
              href={articleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-start justify-end gap-1.5 break-words text-right text-xs font-medium leading-tight text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
              data-testid={`link-read-source-${article.id}`}
            >
              <SourceFavicon url={articleUrl} className="mt-px h-4 w-4" />
              <span>
                {language === "es" ? `Leer en ${source} ` : `Read on ${source} `}
                <span aria-hidden="true" className="citizai-source-arrow">→</span>
              </span>
            </a>
            {needsTranslation && (
              <a
                href={getTranslatedUrl(articleUrl, userLanguage!)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/80 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`${homeText("translate", language)} ${homeText("articleIn", language)} ${articleLang}`}
              >
                <Languages className="h-3 w-3" />
                {homeText("translate", language)}
              </a>
            )}
          </div>
        </div>

        <TopicBadges title={title} summary={article.summary} />

        <div className="flex flex-wrap items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
          <Button
            variant={isReadLater ? "secondary" : "ghost"}
            size="icon"
            className="h-8 w-8"
            aria-label={isReadLater ? homeText("removeSaved", language) : homeText("saveForLater", language)}
            title={isReadLater ? homeText("removeSaved", language) : homeText("saveForLater", language)}
            aria-pressed={!!isReadLater}
            data-state={isReadLater ? "on" : "off"}
            onClick={() => onReadLater?.(article.id)}
            data-testid={`button-read-later-${article.id}`}
          >
            <Bookmark className={`h-4 w-4 ${isReadLater ? "fill-current" : ""}`} />
          </Button>
          <Button
            variant={isFollowing ? "secondary" : "ghost"}
            size="icon"
            className="h-8 w-8"
            aria-label={isFollowing ? homeText("following", language) : homeText("followForUpdates", language)}
            title={isFollowing ? homeText("following", language) : homeText("followForUpdates", language)}
            onClick={() => onFollow?.(article.id)}
            data-testid={`button-follow-${article.id}`}
          >
            <BellPlus className={`h-4 w-4 ${isFollowing ? "fill-current" : ""}`} />
          </Button>
          {article.eventDate && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label={homeText("addToCalendar", language)}
              title={homeText("addToCalendar", language)}
              onClick={addToCalendar}
              data-testid={`button-calendar-${article.id}`}
            >
              <Calendar className="h-4 w-4" />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                aria-label={homeText("shareArticle", language)}
                title={homeText("shareArticle", language)}
                onClick={async (event) => {
                  const usedNativeShare = await nativeShare()
                  if (usedNativeShare) event.preventDefault()
                }}
                data-testid={`button-share-${article.id}`}
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => void copyLink()} data-testid={`share-copy-${article.id}`}>
                {linkCopied ? <Check className="mr-2 h-4 w-4" /> : <LinkIcon className="mr-2 h-4 w-4" />}
                {linkCopied ? homeText("copied", language) : homeText("copyLink", language)}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => { window.location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(articleUrl)}` }} data-testid={`share-email-${article.id}`}>
                <Mail className="mr-2 h-4 w-4" />
                {homeText("email", language)}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => shareArticle("twitter")} data-testid={`share-twitter-${article.id}`}>{homeText("shareTwitter", language)}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => shareArticle("bluesky")} data-testid={`share-bluesky-${article.id}`}>{homeText("shareBluesky", language)}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => shareArticle("facebook")} data-testid={`share-facebook-${article.id}`}>{homeText("shareFacebook", language)}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => shareArticle("linkedin")} data-testid={`share-linkedin-${article.id}`}>{homeText("shareLinkedIn", language)}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline"
            size="sm"
            className="h-auto min-h-8 max-w-full whitespace-normal break-words px-2.5 text-center text-xs leading-tight"
            onClick={() => onSummarize?.(article.id)}
            data-testid={`button-impact-${article.id}`}
            title={ownAIName ? (language === "es" ? `Se abre en ${ownAIName}` : `Opens in ${ownAIName}`) : undefined}
          >
            {homeText("howImpact", language)}
            {ownAIName && <>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="sr-only">{language === "es" ? `(se abre en ${ownAIName})` : `(opens in ${ownAIName})`}</span>
            </>}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <p className="mb-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
          {snippet}
        </p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground/75" data-testid={`text-source-${article.id}`}>{source}</span>
          <span aria-hidden="true">·</span>
          <time data-testid={`text-time-${article.id}`} dateTime={hasValidDate ? publishedAt.toISOString() : undefined}>
            {hasValidDate ? formatDistanceToNow(publishedAt, {
              addSuffix: true,
              locale: language === "es" ? es : enUS,
            }) : language === "es" ? "Fecha no disponible" : "Date unavailable"}
          </time>
        </div>
      </CardContent>
    </Card>
  )
}

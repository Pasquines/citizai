import { useState } from "react"
import { Bell, ExternalLink, MessageSquareText, PenLine, Share2, Sparkles } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy, useInterfaceLanguage } from "@/lib/interface-language"
import { shareLink } from "@/lib/feed-actions"
import { SourceFavicon } from "./SourceFavicon"
import { TopicBadges } from "./TopicBadges"
import CommentWizard from "./CommentWizard"
import ReminderDialog from "./feed/ReminderDialog"
import { deadlineReminders, type CalendarFileEvent, type Lang } from "@shared/feed-cards"

export interface CommentOpportunity {
  id: string
  title: string
  kind: string
  summary: string | null
  issuer: string | null
  commentsCloseOn: string
  url: string
  commentUrl: string
  /** Who runs the comment period when it isn't the Federal Register (Virginia Regulatory Town Hall). */
  source?: string
  stage?: string | null
  /** Its page on citiz.ai, for sharing. */
  page?: string
  /** The deadline's time zone, for reminders. Defaults to the reader's. */
  timeZone?: string
}

const DAY = 24 * 60 * 60 * 1000
const BAR_DAYS = 28

/** Days left counting today, in the reader's calendar (the deadline is a date, not a time). */
export function daysLeft(closesOn: string, now = new Date()) {
  const [y, m, d] = closesOn.slice(0, 10).split("-").map(Number)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((Date.UTC(y, m - 1, d) - today) / DAY)
}

const tile = "flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-lg border border-[#0A3161]/70 px-1 py-2 text-center text-[11px] font-semibold uppercase leading-tight tracking-wide text-[#0A3161] transition-colors hover:bg-[#0A3161]/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:border-[#8fb0e0]/70 dark:text-[#8fb0e0] dark:hover:bg-[#8fb0e0]/10 [&_svg]:h-4 [&_svg]:w-4"

/** A document open for public comment (Federal Register, or a state's own forum): something to do, not something to read. */
export default function CommentOpportunityCard({ item, onImpact, ownAIName, userLocation }: {
  item: CommentOpportunity
  onImpact?: (id: string) => void
  ownAIName?: string
  userLocation?: string | null
}) {
  const ui = useInterfaceCopy()
  const lang: Lang = useInterfaceLanguage() === "es" ? "es" : "en"
  const { toast } = useToast()
  const [writing, setWriting] = useState(false)
  const [reminding, setReminding] = useState(false)
  const left = daysLeft(item.commentsCloseOn)
  const closesDate = new Date(`${item.commentsCloseOn.slice(0, 10)}T12:00:00Z`)
  const closes = closesDate.toLocaleDateString(ui("en-US", "es-US"), { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
  const urgent = left <= 7
  const remaining = left <= 0 ? ui("Last day", "Último día") : left === 1 ? ui("1 day left", "Queda 1 día") : ui(`${left} days left`, `Quedan ${left} días`)
  const titleId = `comment-${item.id}-title`
  const timeZone = item.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const official = item.source ?? "Federal Register"
  const calendar: CalendarFileEvent = {
    uid: item.id,
    title: ui(`Public comment closes: ${item.title}`, `Cierre de comentarios: ${item.title}`),
    description: [official, item.issuer, item.commentUrl].filter(Boolean).join("\n"),
    url: item.commentUrl,
    start: { day: item.commentsCloseOn.slice(0, 10) },
  }
  const filled = Math.max(0.04, Math.min(1, Math.max(left, 0) / BAR_DAYS))

  const share = async () => {
    const result = await shareLink(item.title, item.page ?? item.url)
    if (result === "copied") toast({ title: ui("Link copied", "Enlace copiado") })
    if (result === "failed") toast({ title: ui("Couldn't copy the link", "No se pudo copiar el enlace"), variant: "destructive" })
  }

  return (
    <Card
      role="article"
      aria-labelledby={titleId}
      data-testid={`card-comment-${item.id}`}
      className="flex h-full flex-col overflow-hidden border-l-4 border-l-[#0A3161] bg-[#0A3161]/[0.03] dark:border-l-[#8fb0e0] dark:bg-[#8fb0e0]/[0.05]"
    >
      <CardContent className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#0A3161] dark:text-[#8fb0e0]">
          <MessageSquareText className="h-4 w-4" aria-hidden="true" />
          {ui("Open for public comment", "Abierto a comentarios del público")}
        </p>

        <h3 id={titleId} className="text-base font-semibold leading-snug text-foreground">{item.title}</h3>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <SourceFavicon url={item.url} />
          <span>{[official, item.kind, item.stage ? ui(`${item.stage} stage`, `Etapa: ${item.stage}`) : null, item.issuer].filter(Boolean).join(" · ")}</span>
        </p>

        <TopicBadges title={item.title} summary={item.summary} />

        {item.summary && <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>}

        <div className="rounded-lg bg-muted/60 p-3" data-testid={`comment-deadline-${item.id}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <p className={`text-xl font-bold leading-none tabular-nums ${urgent ? "text-[#B31942] dark:text-[#f07a93]" : "text-[#0A3161] dark:text-[#8fb0e0]"}`}>{remaining}</p>
            <p className="text-xs text-muted-foreground">{ui(`Closes ${closes}`, `Cierra el ${closes}`)}</p>
          </div>
          <div aria-hidden="true" className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0A3161]/15 dark:bg-[#8fb0e0]/20">
            <div className={`h-full rounded-full ${urgent ? "bg-[#B31942] dark:bg-[#f07a93]" : "bg-[#0A3161] dark:bg-[#8fb0e0]"}`} style={{ width: `${filled * 100}%` }} />
          </div>
        </div>

        <Button asChild className="w-full bg-[#B31942] text-white hover:bg-[#B31942]/90 dark:bg-[#f07a93] dark:text-[#0A131F] dark:hover:bg-[#f07a93]/90">
          <a href={item.commentUrl} target="_blank" rel="noopener noreferrer" data-testid={`link-comment-${item.id}`}>
            {item.source ? ui("Comment on the official site", "Comentar en el sitio oficial") : ui("Submit a comment", "Enviar un comentario")}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">{ui("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
          </a>
        </Button>

        <div className={`grid gap-2 ${onImpact ? "grid-cols-3" : "grid-cols-2"}`}>
          <button type="button" className={tile} onClick={() => setReminding(true)} data-testid={`button-remind-comment-${item.id}`}>
            <Bell aria-hidden="true" />
            {ui("Remind me", "Recuérdame")}
          </button>
          <button type="button" className={tile} onClick={() => setWriting(true)} data-testid={`button-write-comment-${item.id}`}>
            <PenLine aria-hidden="true" />
            {ui("Help me write it", "Ayúdame a escribirlo")}
          </button>
          {onImpact && (
            <button
              type="button"
              className={tile}
              onClick={() => onImpact(item.id)}
              data-testid={`button-impact-comment-${item.id}`}
              title={ownAIName ? ui(`Opens in ${ownAIName}`, `Se abre en ${ownAIName}`) : undefined}
            >
              <Sparkles aria-hidden="true" />
              {ui("How does this impact me?", "¿Cómo me afecta?")}
              {ownAIName && <span className="sr-only">{ui(`(opens in ${ownAIName})`, `(se abre en ${ownAIName})`)}</span>}
            </button>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button type="button" size="sm" variant="outline" onClick={share}>
            <Share2 aria-hidden="true" />
            {ui("Share", "Compartir")}
          </Button>
          <Button asChild size="sm" variant="ghost" className="text-muted-foreground">
            <a href={item.url} target="_blank" rel="noopener noreferrer">
              {ui("Read the notice", "Leer el aviso")}
              <span className="sr-only">{ui("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
            </a>
          </Button>
        </div>
      </CardContent>
      <CommentWizard open={writing} onOpenChange={setWriting} title={item.title} kind={item.kind} commentUrl={item.commentUrl} place={userLocation} />
      <ReminderDialog
        open={reminding}
        onOpenChange={setReminding}
        lang={lang}
        timeZone={timeZone}
        options={deadlineReminders(item.commentsCloseOn, timeZone, new Date())}
        preferred="day-before"
        item={{
          itemId: item.id,
          title: item.title,
          body: lang === "es" ? `Los comentarios del público cierran el ${closes}` : `Public comment closes ${closes}`,
          url: item.page ?? item.commentUrl,
          calendar,
        }}
      />
    </Card>
  )
}

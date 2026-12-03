import { useState } from "react"
import { MessageSquareText, ExternalLink, PenLine } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useInterfaceCopy } from "@/lib/interface-language"
import { SourceFavicon } from "./SourceFavicon"
import { TopicBadges } from "./TopicBadges"
import CommentWizard from "./CommentWizard"

export interface CommentOpportunity {
  id: string
  title: string
  kind: string
  summary: string | null
  issuer: string | null
  commentsCloseOn: string
  url: string
  commentUrl: string
}

const DAY = 24 * 60 * 60 * 1000

/** Days left counting today, in the reader's calendar (the deadline is a date, not a time). */
export function daysLeft(closesOn: string, now = new Date()) {
  const [y, m, d] = closesOn.slice(0, 10).split("-").map(Number)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((Date.UTC(y, m - 1, d) - today) / DAY)
}

/** A Federal Register document open for comment: something to do, not something to read. */
export default function CommentOpportunityCard({ item, onImpact, ownAIName, userLocation }: {
  item: CommentOpportunity
  onImpact?: (id: string) => void
  ownAIName?: string
  userLocation?: string | null
}) {
  const ui = useInterfaceCopy()
  const [writing, setWriting] = useState(false)
  const left = daysLeft(item.commentsCloseOn)
  const closes = new Date(`${item.commentsCloseOn.slice(0, 10)}T12:00:00Z`)
    .toLocaleDateString(ui("en-US", "es-US"), { month: "short", day: "numeric", timeZone: "UTC" })
  const urgent = left <= 7
  const remaining = left <= 0 ? ui("last day", "último día") : left === 1 ? ui("1 day left", "queda 1 día") : ui(`${left} days left`, `quedan ${left} días`)
  const titleId = `comment-${item.id}-title`

  return (
    <Card
      role="article"
      aria-labelledby={titleId}
      data-testid={`card-comment-${item.id}`}
      className="flex h-full flex-col overflow-hidden border-l-4 border-l-[#0A3161] bg-[#0A3161]/[0.03] dark:border-l-[#8fb0e0] dark:bg-[#8fb0e0]/[0.05]"
    >
      <CardContent className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#0A3161] dark:text-[#8fb0e0]">
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            {ui("Open for public comment", "Abierto a comentarios del público")}
          </p>
          <p className={`rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${urgent
            ? "bg-[#B31942]/10 text-[#B31942] dark:bg-[#f07a93]/15 dark:text-[#f07a93]"
            : "bg-muted text-muted-foreground"}`}>
            {ui(`Closes ${closes}`, `Cierra el ${closes}`)} · {remaining}
          </p>
        </div>

        <h3 id={titleId} className="text-base font-semibold leading-snug text-foreground">{item.title}</h3>

        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <SourceFavicon url={item.url} />
          <span>{["Federal Register", item.kind, item.issuer].filter(Boolean).join(" · ")}</span>
        </p>

        <TopicBadges title={item.title} summary={item.summary} />

        {item.summary && <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Button asChild size="sm" className="bg-[#0A3161] text-white hover:bg-[#0A3161]/90 dark:bg-[#8fb0e0] dark:text-[#0A131F] dark:hover:bg-[#8fb0e0]/90">
            <a href={item.commentUrl} target="_blank" rel="noopener noreferrer" data-testid={`link-comment-${item.id}`}>
              {ui("Submit a comment", "Enviar un comentario")}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">{ui("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
            </a>
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setWriting(true)} data-testid={`button-write-comment-${item.id}`}>
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            {ui("Help me write it", "Ayúdame a escribirlo")}
          </Button>
          {onImpact && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onImpact(item.id)}
              data-testid={`button-impact-comment-${item.id}`}
              title={ownAIName ? ui(`Opens in ${ownAIName}`, `Se abre en ${ownAIName}`) : undefined}
            >
              {ui("How does this impact me?", "¿Cómo me afecta?")}
              {ownAIName && <>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="sr-only">{ui(`(opens in ${ownAIName})`, `(se abre en ${ownAIName})`)}</span>
              </>}
            </Button>
          )}
          <Button asChild size="sm" variant="ghost" className="text-muted-foreground">
            <a href={item.url} target="_blank" rel="noopener noreferrer">
              {ui("Read the notice", "Leer el aviso")}
              <span className="sr-only">{ui("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
            </a>
          </Button>
        </div>
      </CardContent>
      <CommentWizard open={writing} onOpenChange={setWriting} title={item.title} kind={item.kind} commentUrl={item.commentUrl} place={userLocation} />
    </Card>
  )
}

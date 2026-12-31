import { useRef, useState } from "react"
import { Bell, CalendarDays, CalendarPlus, Clock, ExternalLink, MapPin, MessageSquare, Share2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { useAiOff } from "@/lib/ai-off"
import { useInterfaceLanguage } from "@/lib/interface-language"
import { downloadCalendarFile, shareLink } from "@/lib/feed-actions"
import ReminderDialog from "./ReminderDialog"
import {
  formatDay, formatMeetingTime, meetingQuestion, meetingReminders, relativeDay, ymdIn,
  type CalendarFileEvent, type FeedMeeting, type FeedMeetings, type Lang,
} from "@shared/feed-cards"

// Upcoming public meetings in the reader's place, as one card: the next meeting with its time and place
// as the official calendar posted them, actions (calendar, reminder, meeting page, the reader's own AI,
// share), and the next few meetings, which the reader can bring to the front.

const SOURCE_NOTES: Record<string, Record<Lang, string>> = {
  "open-dc": {
    en: "From the DC Office of Open Government's meeting calendar (open-dc.gov). Times and places as posted.",
    es: "Del calendario de reuniones de la Oficina de Gobierno Abierto de DC (open-dc.gov). Horas y lugares como se publicaron.",
  },
}

const tile = "flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 text-[11px] font-semibold uppercase leading-tight tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 [&_svg]:h-4 [&_svg]:w-4"
const outlineTile = `${tile} border-[#0A3161]/70 text-[#0A3161] hover:bg-[#0A3161]/[0.05] dark:border-[#8fb0e0]/70 dark:text-[#8fb0e0] dark:hover:bg-[#8fb0e0]/10`

export function meetingCalendarEvent(meeting: FeedMeeting, source: string, lang: Lang): CalendarFileEvent {
  return {
    uid: meeting.id, title: meeting.title, location: meeting.location, url: meeting.url,
    description: [meeting.publicBody, meeting.url, SOURCE_NOTES[source]?.[lang]].filter(Boolean).join("\n"),
    start: { at: meeting.startsAt, end: meeting.endsAt },
  }
}

export default function MeetingCard({ data, onAskAI, now = new Date() }: {
  data: FeedMeetings
  /** Opens the reader's own AI with text they can edit first. */
  onAskAI?: (question: string) => void
  now?: Date
}) {
  const lang: Lang = useInterfaceLanguage() === "es" ? "es" : "en"
  const t = (en: string, es: string) => lang === "es" ? es : en
  const { toast } = useToast()
  const aiOff = useAiOff()
  const [featuredId, setFeaturedId] = useState(data.meetings[0]?.id)
  const [reminding, setReminding] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const meeting = data.meetings.find(m => m.id === featuredId) ?? data.meetings[0]
  if (!meeting) return null

  const zone = data.timeZone
  const start = new Date(meeting.startsAt)
  const day = ymdIn(start, zone)
  const time = formatMeetingTime(meeting, zone, lang)
  const when = `${formatDay(start, zone, lang)}, ${time}`
  const others = data.meetings.filter(m => m.id !== meeting.id).slice(0, 3)
  const titleId = `meeting-${meeting.id}-title`
  const part = (options: Intl.DateTimeFormatOptions) => start.toLocaleDateString(lang === "es" ? "es-US" : "en-US", { ...options, timeZone: zone })
  const calendarEvent = meetingCalendarEvent(meeting, data.source, lang)
  const showAI = !!onAskAI && !aiOff

  const feature = (id: string) => {
    setFeaturedId(id)
    window.requestAnimationFrame(() => headingRef.current?.focus())
  }

  const share = async () => {
    const result = await shareLink(meeting.title, meeting.page)
    if (result === "copied") toast({ title: t("Link copied", "Enlace copiado") })
    if (result === "failed") toast({ title: t("Couldn't copy the link", "No se pudo copiar el enlace"), variant: "destructive" })
  }

  const addToCalendar = () => {
    downloadCalendarFile(calendarEvent)
    toast({ title: t("Calendar file downloaded", "Archivo de calendario descargado"), description: t("Open it to add the meeting to your calendar.", "Ábrelo para añadir la reunión a tu calendario.") })
  }

  return (
    <Card role="article" aria-labelledby={titleId} data-testid={`card-meeting-${meeting.id}`}
      className="flex h-full flex-col overflow-hidden border-l-4 border-l-[#0A3161] bg-[#0A3161]/[0.03] dark:border-l-[#8fb0e0] dark:bg-[#8fb0e0]/[0.05]">
      <CardContent className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#0A3161] dark:text-[#8fb0e0]">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          {t("Public meeting", "Reunión pública")} · {relativeDay(day, ymdIn(now, zone), lang)}
        </p>

        <div className="flex items-start gap-3">
          <div aria-hidden="true" className="flex w-14 shrink-0 flex-col overflow-hidden rounded-lg border border-[#0A3161]/30 bg-background text-center dark:border-[#8fb0e0]/40">
            <span className="bg-[#0A3161] py-0.5 text-[11px] font-bold uppercase tracking-wide text-white dark:bg-[#8fb0e0] dark:text-[#0A131F]">{part({ month: "short" }).replace(".", "")}</span>
            <span className="pt-1 text-xl font-bold leading-none text-[#0A3161] dark:text-[#8fb0e0]">{part({ day: "numeric" })}</span>
            <span className="pb-1 text-[11px] font-medium uppercase text-muted-foreground">{part({ weekday: "short" }).replace(".", "")}</span>
          </div>
          <div className="min-w-0">
            {meeting.publicBody && !meeting.title.toLowerCase().includes(meeting.publicBody.toLowerCase()) && <p className="text-xs text-muted-foreground">{meeting.publicBody}</p>}
            <h3 id={titleId} ref={headingRef} tabIndex={-1} className="text-base font-semibold leading-snug text-foreground focus:outline-none">{meeting.title}</h3>
          </div>
        </div>

        <ul className="space-y-1.5 text-sm text-foreground">
          <li className="flex items-start gap-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span><span className="sr-only">{t("When:", "Cuándo:")} </span><time dateTime={meeting.startsAt}>{when}</time></span>
          </li>
          {meeting.location && (
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span><span className="sr-only">{t("Where:", "Dónde:")} </span>{meeting.location}</span>
            </li>
          )}
        </ul>

        <div className={`grid gap-2 ${showAI ? "grid-cols-2 sm:grid-cols-4 xl:grid-cols-2" : "grid-cols-3"}`}>
          <button type="button" onClick={addToCalendar} data-testid={`button-meeting-calendar-${meeting.id}`}
            className={`${tile} border-[#B31942] bg-[#B31942] text-white hover:bg-[#B31942]/90 dark:border-[#f07a93] dark:bg-[#f07a93] dark:text-[#0A131F]`}>
            <CalendarPlus aria-hidden="true" />
            {t("Calendar", "Calendario")}
          </button>
          <button type="button" onClick={() => setReminding(true)} className={outlineTile} data-testid={`button-meeting-remind-${meeting.id}`}>
            <Bell aria-hidden="true" />
            {t("Remind me", "Recuérdame")}
          </button>
          <a href={meeting.url} target="_blank" rel="noopener noreferrer" className={outlineTile}>
            <ExternalLink aria-hidden="true" />
            {t("Meeting page", "Página")}
            <span className="sr-only">{t("(official, opens in a new tab)", "(oficial, se abre en una pestaña nueva)")}</span>
          </a>
          {showAI && (
            <button type="button" onClick={() => onAskAI!(meetingQuestion(meeting, when, lang))} className={outlineTile} data-testid={`button-meeting-ask-${meeting.id}`}
              aria-label={t("Ask my AI about this meeting", "Preguntar a mi IA sobre esta reunión")}>
              <MessageSquare aria-hidden="true" />
              {t("Ask my AI", "Mi IA")}
            </button>
          )}
        </div>

        {others.length > 0 && (
          <section aria-labelledby={`${titleId}-more`} className="border-t pt-3">
            <h4 id={`${titleId}-more`} className="mb-1 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              {t("More meetings coming up", "Más reuniones próximas")}
            </h4>
            <ul className="divide-y">
              {others.map(other => {
                const otherStart = new Date(other.startsAt)
                const otherDay = otherStart.toLocaleDateString(lang === "es" ? "es-US" : "en-US", { weekday: "short", month: "short", day: "numeric", timeZone: zone })
                const otherTime = otherStart.toLocaleTimeString(lang === "es" ? "es-US" : "en-US", { hour: "numeric", minute: "2-digit", timeZone: zone })
                return (
                  <li key={other.id}>
                    <button type="button" onClick={() => feature(other.id)} className="flex w-full items-start gap-3 py-2 text-left hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="flex w-24 shrink-0 flex-col text-xs font-bold uppercase leading-snug text-[#0A3161] dark:text-[#8fb0e0]"><span>{otherDay}</span><span className="font-semibold">{otherTime}</span></span>
                      <span className="text-sm leading-snug text-foreground">{other.title}{other.location ? <span className="text-muted-foreground"> · {other.location}</span> : null}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" size="sm" onClick={share}>
            <Share2 aria-hidden="true" />
            {t("Share", "Compartir")}
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`${lang === "es" ? "/es" : ""}/${data.slug}/meetings`}>{t("All meetings", "Ver todas")}</a>
          </Button>
        </div>

        {SOURCE_NOTES[data.source] && <p className="text-xs text-muted-foreground">{SOURCE_NOTES[data.source][lang]}</p>}
      </CardContent>
      <ReminderDialog
        open={reminding}
        onOpenChange={setReminding}
        lang={lang}
        timeZone={zone}
        options={meetingReminders(meeting.startsAt, zone, new Date())}
        preferred="morning-of"
        item={{ itemId: meeting.id, title: meeting.title, body: [when, meeting.location].filter(Boolean).join(" · "), url: meeting.page, calendar: calendarEvent }}
      />
    </Card>
  )
}

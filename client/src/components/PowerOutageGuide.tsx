import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Zap, ExternalLink } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"
import { outageGuideFor, outageGuides, POWER_GUIDE_CHECKED, type Channel, type Copy } from "@shared/power-outages"

interface PowerOutageGuideProps {
  location?: string
  language?: string | null
}

const checkedDate = (language: "en" | "es") =>
  new Date(`${POWER_GUIDE_CHECKED}T12:00:00Z`).toLocaleDateString(language === "es" ? "es-PR" : "en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })

export default function PowerOutageGuide({ location, language }: PowerOutageGuideProps) {
  const ui = useInterfaceCopy(language)
  const lang: "en" | "es" = ui("en", "es") === "es" ? "es" : "en"
  const [id, setId] = useState(() => (outageGuideFor(location) ?? outageGuides[0]).id)
  const guide = outageGuides.find(g => g.id === id) ?? outageGuides[0]
  const say = (copy: Copy) => copy[lang]

  const channel = (item: Channel, index: number) => {
    const external = item.href?.startsWith("http")
    return (
      <li key={index}>
        {item.href ? (
          <a href={item.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="inline-flex items-start gap-1 text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
            {say(item)}
            {external && <ExternalLink className="mt-1 h-3 w-3 shrink-0" aria-label={ui("opens in a new tab", "se abre en una pestaña nueva")} />}
          </a>
        ) : say(item)}
      </li>
    )
  }

  const section = (title: string, items: Array<Copy | Channel>, links = false) => items.length > 0 && (
    <section>
      <h3 className="mb-1.5 text-sm font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item, index) => links ? channel(item, index) : <li key={index}>{say(item)}</li>)}
      </ul>
    </section>
  )

  return (
    <Card data-testid="power-outage-guide">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Zap className="h-5 w-5 text-[#0A3161]" aria-hidden="true" />
          {ui("Power outages", "Averías eléctricas")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {ui("How to report an outage to your utility, and what to expect. Only what each utility publishes.",
              "Cómo reportar una avería a tu compañía eléctrica y qué esperar. Solo lo que publica cada compañía.")}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div role="group" aria-label={ui("Territory", "Territorio")} className="flex flex-wrap gap-2">
          {outageGuides.map(g => (
            <button
              key={g.id}
              type="button"
              aria-pressed={g.id === id}
              onClick={() => setId(g.id)}
              className="min-h-11 rounded-md border px-3 text-sm font-medium transition-colors aria-pressed:border-[#0A3161] aria-pressed:bg-[#0A3161] aria-pressed:text-white hover:border-[#0A3161]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid={`outage-guide-${g.id}`}
            >
              {say(g.place)}
            </button>
          ))}
        </div>

        <div className="space-y-4" aria-live="polite">
          <p className="text-sm">
            <a href={guide.site} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
              {guide.utility}
            </a>
          </p>
          {section(ui("How to report", "Cómo reportar"), guide.report, true)}
          {section(ui("What to report", "Qué reportar"), guide.include)}
          {section(ui("Check status and updates", "Estatus y actualizaciones"), guide.status, true)}
          {section(ui("What to expect", "Qué esperar"), guide.expect)}
          {section(ui("Stay safe", "Seguridad"), guide.safety)}
          {guide.note && <p className="rounded-md bg-muted/50 p-3 text-sm">{say(guide.note)}</p>}

          <section className="border-t pt-3 text-xs text-muted-foreground">
            <h3 className="mb-1 font-semibold">{ui("Sources", "Fuentes")}</h3>
            <ul className="space-y-1">
              {guide.sources.map(source => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{source.title}</a>
                </li>
              ))}
            </ul>
            <p className="mt-2">
              {ui(`Last checked ${checkedDate(lang)}. Numbers can change: confirm on the utility's site.`,
                  `Verificado el ${checkedDate(lang)}. Los números pueden cambiar: confírmalos en el sitio de la compañía.`)}
            </p>
          </section>
        </div>
      </CardContent>
    </Card>
  )
}

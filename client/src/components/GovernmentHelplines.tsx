import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Phone } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"
import { helplines, HELPLINES_CHECKED, type Helpline } from "@shared/helplines"

interface GovernmentHelplinesProps {
  location?: string
  language?: string | null
}

const sourceName = (url: string) => new URL(url).hostname.replace(/^www\./, "")

export default function GovernmentHelplines({ language }: GovernmentHelplinesProps) {
  const ui = useInterfaceCopy(language)
  const lang: "en" | "es" = ui("en", "es") === "es" ? "es" : "en"
  const checked = new Date(`${HELPLINES_CHECKED}T12:00:00Z`).toLocaleDateString(lang === "es" ? "es-PR" : "en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })

  const groups: Array<{ id: Helpline["group"]; title: string }> = [
    { id: "crisis", title: ui("Crisis and support", "Crisis y apoyo") },
    { id: "services", title: ui("Federal services", "Servicios federales") },
    { id: "congress", title: ui("Congress", "Congreso") },
  ]

  return (
    <Card data-testid="government-helplines">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Phone className="h-5 w-5 text-[#0A3161]" aria-hidden="true" />
          {ui("National helplines", "Líneas de ayuda nacionales")}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {ui(`Each number is from the official site linked under it, checked ${checked}.`,
              `Cada número viene del sitio oficial enlazado debajo, verificado el ${checked}.`)}
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        {groups.map(group => (
          <section key={group.id} aria-labelledby={`helplines-${group.id}`}>
            <h3 id={`helplines-${group.id}`} className="mb-2 text-sm font-semibold">{group.title}</h3>
            <ul className="divide-y rounded-md border">
              {helplines.filter(line => line.group === group.id).map(line => (
                <li key={line.id} className="space-y-1 p-3" data-testid={`helpline-${line.id}`}>
                  <p className="text-sm font-medium">{line.name[lang]}</p>
                  <p className="text-sm text-muted-foreground">{line.what[lang]}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {line.contacts.map(contact => (
                      <a key={contact.href + contact.en} href={contact.href} className="inline-flex min-h-11 items-center text-sm font-medium text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                        {contact[lang]}
                      </a>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {ui("Source: ", "Fuente: ")}
                    {line.sources.map((url, index) => (
                      <span key={url}>
                        {index > 0 && ", "}
                        <a href={url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{sourceName(url)}</a>
                      </span>
                    ))}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  )
}

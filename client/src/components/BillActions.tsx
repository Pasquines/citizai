import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Bell, BellRing, ExternalLink, Megaphone, Phone, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useInterfaceCopy } from "@/lib/interface-language"
import { legislatureActions } from "@shared/legislature-actions"
import { isWatched, readWatchedBills, unwatchBill, watchBill, WATCHED_BILLS_EVENT } from "@/lib/watched-bills"

type MyOfficials = { officials: Array<{ name: string; office: string; phone: string | null; contactUrl: string | null }> }

const actionClass = "h-auto min-h-9 whitespace-normal text-left text-xs"

/** Ways to take part in a bill: contact lawmakers, testify where the legislature
 *  explains how, and follow it. Links come from shared/legislature-actions.ts. */
export default function BillActions({ jurisdiction, label, url, language }: {
  jurisdiction: string
  label: string
  url?: string
  language?: string
}) {
  const ui = useInterfaceCopy(language)
  const lang = ui("en", "es") === "es" ? "es" : "en"
  const actions = legislatureActions(jurisdiction)
  const isCongress = jurisdiction === "us"
  const [showCongress, setShowCongress] = useState(false)
  const [following, setFollowing] = useState(() => isWatched(readWatchedBills(), label, url))

  useEffect(() => {
    const sync = () => setFollowing(isWatched(readWatchedBills(), label, url))
    window.addEventListener(WATCHED_BILLS_EVENT, sync)
    return () => window.removeEventListener(WATCHED_BILLS_EVENT, sync)
  }, [label, url])

  // The reader's own members of Congress, from the House Clerk and Senate lists.
  const { data: mine, isLoading } = useQuery<MyOfficials | null>({
    queryKey: ["/api/officials/mine"],
    queryFn: async () => {
      const res = await fetch("/api/officials/mine", { credentials: "include" })
      return res.ok ? res.json() : null
    },
    enabled: isCongress && showCongress,
    staleTime: 60 * 60 * 1000,
    retry: false,
  })

  // A toggle: follow, or stop following, this bill in the reader's watchlist.
  const toggleFollow = () => {
    if (following) {
      const key = label.trim().toLowerCase()
      const entry = readWatchedBills().find(b => (url && b.url === url) || b.name.trim().toLowerCase() === key)
      if (entry) unwatchBill(entry.id)
      setFollowing(false)
    } else {
      watchBill(label, url)
      setFollowing(true)
    }
  }

  return (
    <div className="space-y-2 border-t pt-3" data-testid="bill-actions">
      <div className="flex flex-wrap gap-2" role="group" aria-label={ui(`Take part: ${label}`, `Participa: ${label}`)}>
        {isCongress ? (
          <Button type="button" variant="outline" size="sm" className={actionClass} aria-expanded={showCongress} onClick={() => setShowCongress(v => !v)} data-testid="bill-action-contact">
            <Users aria-hidden="true" />
            {ui("Contact your members of Congress", "Contacta a tus miembros del Congreso")}
          </Button>
        ) : actions?.lawmakers.map(link => (
          <Button key={link.url} asChild variant="outline" size="sm" className={actionClass}>
            <a href={link.url} target="_blank" rel="noopener noreferrer" data-testid="bill-action-lawmakers">
              <Users aria-hidden="true" />
              {link[lang]}
              <ExternalLink aria-hidden="true" />
              <span className="sr-only">{ui("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
            </a>
          </Button>
        ))}
        {actions?.takePart && (
          <Button asChild variant="outline" size="sm" className={actionClass}>
            <a href={actions.takePart.url} target="_blank" rel="noopener noreferrer" data-testid="bill-action-take-part">
              <Megaphone aria-hidden="true" />
              {actions.takePart[lang]}
              <ExternalLink aria-hidden="true" />
              <span className="sr-only">{ui("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
            </a>
          </Button>
        )}
        <Button type="button" variant="outline" size="sm" className={`${actionClass} ${following ? "border-[#0A3161] bg-[#0A3161]/5 text-[#0A3161] dark:border-[#8fb0e0] dark:text-[#8fb0e0]" : ""}`} onClick={toggleFollow} aria-pressed={following} data-testid="bill-action-follow">
          {following ? <BellRing aria-hidden="true" /> : <Bell aria-hidden="true" />}
          {following ? ui("Following", "Siguiendo") : ui("Follow this bill", "Seguir este proyecto")}
        </Button>
      </div>

      {isCongress && showCongress && (
        <div className="rounded-md border bg-muted/40 p-3 text-xs" aria-live="polite" data-testid="bill-congress-contacts">
          {isLoading ? (
            <p className="text-muted-foreground">{ui("Loading your members of Congress…", "Cargando tus miembros del Congreso…")}</p>
          ) : mine?.officials?.length ? (
            <ul className="space-y-2">
              {mine.officials.map(o => (
                <li key={o.name} className="flex flex-wrap items-center justify-between gap-2">
                  <span><span className="font-medium">{o.name}</span> <span className="text-muted-foreground">· {o.office}</span></span>
                  <span className="flex flex-wrap gap-2">
                    {o.phone && (
                      <Button asChild variant="outline" size="sm" className={actionClass}>
                        <a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} aria-label={ui(`Call ${o.name} at ${o.phone}`, `Llamar a ${o.name} al ${o.phone}`)}>
                          <Phone aria-hidden="true" />{o.phone}
                        </a>
                      </Button>
                    )}
                    {o.contactUrl && (
                      <Button asChild variant="outline" size="sm" className={actionClass}>
                        <a href={o.contactUrl} target="_blank" rel="noopener noreferrer">
                          {ui("Contact form", "Formulario de contacto")}<ExternalLink aria-hidden="true" />
                          <span className="sr-only">{ui(`for ${o.name} (opens in a new tab)`, `de ${o.name} (se abre en una pestaña nueva)`)}</span>
                        </a>
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">{ui("Add your place in Preferences to see your own members here.", "Añade tu lugar en Preferencias para ver aquí a tus miembros.")}</p>
          )}
          <p className="mt-2 text-muted-foreground">
            {ui(`Mention ${label.split(":")[0]} when you call or write.`, `Menciona ${label.split(":")[0]} cuando llames o escribas.`)}{" "}
            {actions?.lawmakers.map(link => (
              <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                {link[lang]}<span className="sr-only">{ui(" on Congress.gov (opens in a new tab)", " en Congress.gov (se abre en una pestaña nueva)")}</span>
              </a>
            ))}
          </p>
        </div>
      )}
    </div>
  )
}

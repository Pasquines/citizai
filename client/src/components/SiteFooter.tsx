import { SiBluesky, SiFacebook, SiInstagram, SiThreads } from "react-icons/si"
import FeedbackDialog from "@/components/FeedbackDialog"
import { useEffect, useState } from "react"
import { Link } from "wouter"
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png"
// Exact copy of https://pasquines.us/wp-content/uploads/2016/09/Pasquines_header.png, bundled so the footer never depends on pasquines.us.
import pasquinesLogo from "@/assets/logos/pasquines-white.png"
import { Landmark, Scale, Users, FileText, Gavel, Scale as License, Code2, BadgeX, CookieIcon } from "lucide-react"
import { useAuthLanguage } from "@/components/auth/auth-language"

/** White House: columned portico, pediment and flag (lucide-style stroke icon). */
function WhiteHouseIcon(props: { className?: string; "aria-hidden"?: boolean | "true" }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 7V2.5h4l-1.2 1.25L16 5h-4" />
      <path d="M5 11l7-4 7 4" />
      <path d="M4 11h16" />
      <path d="M7 11v8M10.3 11v8M13.7 11v8M17 11v8" />
      <path d="M3 21h18" />
    </svg>
  )
}

const SOCIALS = [
  { name: "Bluesky", handle: "@citiz.ai", href: "https://bsky.app/profile/citiz.ai", Icon: SiBluesky },
  { name: "Instagram", handle: "@citizai", href: "https://www.instagram.com/citizai", Icon: SiInstagram },
  { name: "Threads", handle: "@citizai", href: "https://www.threads.com/@citizai", Icon: SiThreads },
  { name: "Facebook", handle: "Citizai", href: "https://www.facebook.com/profile.php?id=61581947292813", Icon: SiFacebook },
]

type BranchItem = { id: string; label: string; detail: string | null; date: string; url: string; live?: boolean }
type FederalStatus = { legislative: BranchItem[]; executive: BranchItem | null; judicial: BranchItem[] | BranchItem | null }

/** "Nov 27" (or "Today") in Eastern time; date-only values are read as calendar dates. */
function shortDate(value: string, es: boolean): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value)
  const date = new Date(dateOnly ? `${value}T12:00:00Z` : value)
  const zone = dateOnly ? "UTC" : "America/New_York"
  const day = (d: Date, z: string) => new Intl.DateTimeFormat("en-CA", { timeZone: z }).format(d)
  if (day(date, zone) === day(new Date(), "America/New_York")) return es ? "hoy" : "today"
  return new Intl.DateTimeFormat(es ? "es" : "en-US", { timeZone: zone, month: "short", day: "numeric" }).format(date)
}

// The makers' donation pages. Citizai itself takes no money.
export const DONATE = { pasquines: "https://pasquines.us/donate-now/", opsin: "https://opsin.design/donate/" }
export const REPO = "https://github.com/Pasquines/citizai"
export const DOCS_SITE = "https://pasquines.github.io/citizai/"
// Research documents in the Pasquines Drive (shared as "anyone with the link can view").
export const DRIVE = {
  literatureReview: "https://docs.google.com/document/d/1j6roS1GTdS778KTHTIxRKYNMar6I2r7vR82j3xi2lH8/view",
  conceptBrief: "https://docs.google.com/document/d/1yS4nn7DbdaW_7swgy94pgSKoEKdpdOy0FUoWQhQhBQU/view",
  surveyMethodology: "https://docs.google.com/document/d/15hqPcm-2ch2XBtsg_k4IElZZlVuw270RGjwtOs1Ugd8/view",
  pollReport: "https://docs.google.com/document/d/1caB26VOXQZ5yufg4N2ZWPgJhyhZw_hur8UvJKJK7I_k/view",
  sources: "https://docs.google.com/spreadsheets/d/1-sD0fCu837IbrkI0PEUyga93FzRgLjVdL7l-4ktqoY8/view",
}
/** Flip to true once the repository and docs are public (launch day, Dec. 1). */
export const OPEN_SOURCE_LIVE = true

/** Shared public footer: a live "who's in session" strip from official sources,
 *  then ballot-style link lists where each oval fills in on hover. */
export function SiteFooter({ mapCredit = false, signedIn = false }: { mapCredit?: boolean; signedIn?: boolean }) {
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const language = useAuthLanguage()
  const t = (en: string, es: string) => language === "es" ? es : en
  const [federal, setFederal] = useState<FederalStatus | null>(null)

  useEffect(() => {
    let live = true
    fetch("/api/federal-status")
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (live && data) setFederal(data) })
      .catch(() => {})
    return () => { live = false }
  }, [])

  const es = language === "es"
  const chamberName = (id: string) => id === "us_house" ? t("House", "Cámara") : t("Senate", "Senado")
  const executiveKind = (kind: string | null) => {
    const k = (kind || "").toLowerCase()
    if (!es) return kind || "Presidential document"
    return k.includes("executive order") ? "Orden ejecutiva" : k.includes("proclamation") ? "Proclamación" : k.includes("memorandum") ? "Memorando" : "Documento presidencial"
  }
  const judicialItems = federal ? (Array.isArray(federal.judicial) ? federal.judicial : federal.judicial ? [federal.judicial] : []) : []
  const branches = federal ? [
    federal.legislative.length ? { title: t("Congress", "Congreso"), Icon: Landmark, items: federal.legislative.map(item => ({
      key: item.id, url: item.url, name: chamberName(item.id), ItemIcon: Users,
      text: item.live ? t("In session", "En sesión") : `${t("Last met", "Última sesión")} ${shortDate(item.date, es)}`,
      live: !!item.live })) } : null,
    federal.executive ? { title: t("White House", "Casa Blanca"), Icon: WhiteHouseIcon, items: [{
      key: "white_house", url: federal.executive.url, name: executiveKind(federal.executive.detail), ItemIcon: FileText,
      text: `${t("signed", "firmado")} ${shortDate(federal.executive.date, es)}`, live: false }] } : null,
    judicialItems.length ? { title: t("Supreme Court", "Tribunal Supremo"), Icon: Scale, items: judicialItems.map(item => ({
      key: item.id, url: item.url, ItemIcon: Gavel, live: !!item.live,
      name: item.id === "court_arguments" ? t("Arguments", "Argumentos orales") : t("Orders", "Órdenes"),
      text: item.id === "court_arguments"
        ? (item.live ? t("in session today", "en sesión hoy") : `${t("next", "próximos")} ${shortDate(item.date, es)}`)
        : `${t("issued", "emitidas")} ${shortDate(item.date, es)}`,
    })) } : null,
  ].filter((branch): branch is NonNullable<typeof branch> => !!branch) : []

  // server: pages the server renders (place pages, credits), opened with a full page load.
  const groups: Array<{ title: string; links: Array<{ label: string; href: string; external?: boolean; server?: boolean }> }> = [
    { title: "Citizai", links: [
      { label: t("Home", "Inicio"), href: "/" },
      { label: t("About", "Acerca de"), href: "/about" },
      { label: t("Get involved", "Participa"), href: "/get-involved" },
      { label: t("Sign in", "Iniciar sesión"), href: "/sign-in" },
      { label: t("Privacy policy", "Política de privacidad"), href: "/privacy" },
      { label: t("Terms of use", "Términos de uso"), href: "/terms" },
      { label: t("Places", "Lugares"), href: es ? "/es/places" : "/places", server: true },
      { label: t("Credits", "Créditos"), href: es ? "/es/credits" : "/credits", server: true },
    ] },
    { title: t("Partner with us", "Colabora"), links: [
      { label: t("Newsrooms", "Medios"), href: "/partners/newsrooms" },
      { label: t("Governments", "Gobiernos"), href: "/partners/governments" },
      { label: t("Civic organizations", "Organizaciones cívicas"), href: "/partners/civic-organizations" },
      { label: t("Developers", "Desarrolladores"), href: "/partners/developers" },
      { label: t("Funders", "Financiadores"), href: "/partners/funders" },
      { label: t("All partnerships", "Todas las colaboraciones"), href: "/partners" },
    ] },
  ]
  // Signed-in readers see the footer inside the app; they don't need "Sign in".
  if (signedIn) groups[0].links = groups[0].links.filter(link => link.href !== "/sign-in")

  return (
    <footer className="citizai-footer" lang={language}>
      <div className="citizai-footer-inner">
        {branches.length > 0 && (
          <section className="citizai-footer-status" aria-labelledby="footer-status-title">
            <h2 id="footer-status-title">{t("Federal government", "Gobierno federal")}</h2>
            <div className="citizai-footer-branches">
              {branches.map(branch => (
                <div key={branch.title} className="citizai-footer-branch">
                  <h3><branch.Icon aria-hidden="true" />{branch.title}</h3>
                  <ul>
                    {branch.items.map(item => (
                      <li key={item.key}>
                        <a href={item.url} target="_blank" rel="noopener noreferrer" data-live={item.live || undefined}>
                          {item.live ? <span className="citizai-footer-dot" aria-hidden="true" /> : <item.ItemIcon className="citizai-footer-chip-icon" aria-hidden="true" />}
                          <span className="citizai-footer-chamber">{item.name}</span>
                          <span className="citizai-footer-state">{item.text}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Socials extend the app: daily actions and news to act on, where people already are. */}
        <section className="citizai-footer-social" aria-labelledby="footer-social-title">
          <div>
            <h2 id="footer-social-title">{t("Take part beyond the app", "Participa fuera de la app")}</h2>
            <p>{t("We post civic actions, deadlines and news you can act on. Follow Citizai where you already are.", "Publicamos acciones cívicas, fechas límite y noticias para actuar. Sigue a Citizai donde ya estás.")}</p>
          </div>
          <ul>
            {SOCIALS.map(({ name, handle, href, Icon }) => (
              <li key={name}>
                <a href={href} target="_blank" rel="noopener noreferrer">
                  <Icon aria-hidden="true" />
                  <span className="sr-only">{t("Citizai on ", "Citizai en ")}</span>
                  <span className="citizai-footer-social-name">{name}</span>
                  <span className="citizai-footer-social-handle">{handle}</span>
                  <span className="sr-only">{t(" (opens in a new tab)", " (se abre en una pestaña nueva)")}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div className="citizai-footer-grid">
          <div className="citizai-footer-brand">
            <Link href="/" className="citizai-footer-logo" aria-label={t("Citizai home", "Inicio de Citizai")}>
              <img src={citizaiIcon} alt="" />
              <span>Citizai</span>
            </Link>
            <p>{t("Civic life, in one calm place.", "La vida cívica, en un solo lugar tranquilo.")}</p>
            <div className="citizai-footer-makers">
              <span className="citizai-footer-muted">{t("Made by", "Creado por")}</span>
              <a href="https://pasquines.us" target="_blank" rel="noopener noreferrer" className="citizai-footer-maker" aria-label="Pasquines">
                <img src={pasquinesLogo} alt="Pasquines" width="92" height="20" />
              </a>
              <span className="citizai-footer-muted">{t("with", "junto a")}</span>
              <a href="https://opsin.design" target="_blank" rel="noopener noreferrer" className="citizai-footer-maker" aria-label="Opsin">
                <img src="https://opsin.design/wp-content/uploads/2020/03/Opsin_logo_white.png" alt="Opsin" height="20" />
              </a>
            </div>
          </div>
          {groups.map(group => (
            <nav key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              <ul className="citizai-footer-ballot">
                {group.links.map(link => (
                  <li key={link.href}>
                    {link.external
                      ? <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
                      : link.server ? <a href={link.href}>{link.label}</a> : <Link href={link.href}>{link.label}</Link>}
                  </li>
                ))}
                {group === groups[0] && (
                  <li><button type="button" className="citizai-footer-link-button" onClick={() => setFeedbackOpen(true)} data-testid="footer-feedback">{t("Send feedback", "Enviar comentarios")}</button></li>
                )}
              </ul>
            </nav>
          ))}
        </div>

        <div className="citizai-footer-base">
          <span>© {new Date().getFullYear()} Citizai</span>
          <ul className="citizai-footer-badges" aria-label={t("About this project", "Sobre este proyecto")}>
            {[
              { href: "https://opensource.org/license/mit", external: true, Icon: License, label: "MIT License" },
              { href: "/partners/developers", external: false, Icon: Code2, label: t("Open source", "Código abierto") },
              { href: "/about#about-stand", external: false, Icon: Scale, label: t("Nonpartisan", "Imparcial") },
              { href: "/about#about-stand", external: false, Icon: BadgeX, label: t("No ads", "Sin anuncios") },
              { href: "https://www.cloudflare.com/web-analytics/", external: true, Icon: CookieIcon, label: t("Cookie-free analytics", "Analítica sin cookies") },
            ].map(({ href, external, Icon, label }) => (
              <li key={label}>
                {external
                  ? <a href={href} target="_blank" rel="noopener noreferrer"><Icon aria-hidden="true" />{label}</a>
                  : <Link href={href}><Icon aria-hidden="true" />{label}</Link>}
              </li>
            ))}
          </ul>
          {mapCredit && (
            <span>
              {t("Street map", "Mapa")}: <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">© Esri</a>
              {" · HERE, Garmin, "}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>
              {" & the GIS user community"}
            </span>
          )}
        </div>
      </div>
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} language={language} />
    </footer>
  )
}

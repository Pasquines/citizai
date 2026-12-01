import { useEffect, useState } from "react"
import { ArrowRight, HandHelping, UserPlus, Handshake, Info, Heart, ExternalLink } from "lucide-react"
import { Link } from "wouter"
import { useAuthLanguage } from "@/components/auth/auth-language"
import { SiteHeader } from "@/components/SiteHeader"
import { SiteFooter, DONATE } from "@/components/SiteFooter"
import { introItem } from "@/lib/page-motion"
import "./partnerships.css"

type HelpTask = { id: string; title: string; skills: string; summary: string; url: string }
type HelpResponse = { available: boolean; tasks: HelpTask[]; boardUrl: string }

const CONTACT = "context@pasquines.us"
const mail = (subject: string) => `mailto:${CONTACT}?subject=${encodeURIComponent(subject)}`

// Same page system as Partners: hero, section heading, numbered rows.
export default function GetInvolved() {
  const language = useAuthLanguage()
  const t = (en: string, es: string) => language === "es" ? es : en
  const [data, setData] = useState<HelpResponse | null>(null)

  useEffect(() => {
    const previous = document.documentElement.lang
    document.documentElement.lang = language
    return () => { document.documentElement.lang = previous }
  }, [language])

  useEffect(() => {
    let live = true
    fetch("/api/get-involved")
      .then(response => response.json())
      .then((body: HelpResponse) => { if (live) setData(body) })
      .catch(() => { if (live) setData({ available: false, tasks: [], boardUrl: "" }) })
    return () => { live = false }
  }, [])

  const tasks = data?.tasks ?? []
  const otherWays = [
    { href: "/sign-up", icon: UserPlus, kicker: t("For residents", "Para residentes"), title: t("Use it and tell us", "Úsalo y cuéntanos"), summary: t("Sign up, follow your area and report what's missing.", "Regístrate, sigue tu zona y avísanos qué falta.") },
    { href: "/partners", icon: Handshake, kicker: t("For organizations", "Para organizaciones"), title: t("Partner with us", "Colabora con nosotros"), summary: t("Newsrooms, governments and civic groups can share information through Citizai.", "Medios, gobiernos y grupos cívicos pueden compartir información a través de Citizai.") },
    { href: "/about", icon: Info, kicker: t("For everyone", "Para todos"), title: t("Spread the word", "Corre la voz"), summary: t("Share Citizai with someone who wants to keep up with civic life.", "Comparte Citizai con alguien que quiera estar al día con la vida cívica.") },
  ]

  const donate = [
    { href: DONATE.pasquines, name: "Pasquines", kicker: t("Newsroom", "Medio"), summary: t("The nonprofit newsroom behind Citizai, covering all five US territories since 2013.", "El medio sin fines de lucro detrás de Citizai, que cubre los cinco territorios de EE. UU. desde 2013.") },
    { href: DONATE.opsin, name: "Opsin", kicker: t("Design studio", "Estudio de diseño"), summary: t("The studio that designs Citizai to be accessible to everyone.", "El estudio que diseña Citizai para que sea accesible para todas las personas.") },
  ]

  return (
    <div className="partnership-page" lang={language}>
      <SiteHeader />
      <main id="get-involved-main" className="partnership-main" tabIndex={-1}>
        <div className="partnership-overview">
          <section className="partnership-hero">
            <div className="partnership-hero-copy">
              <span className="partnership-kicker" {...introItem(0)}>{t("GET INVOLVED", "PARTICIPA")}</span>
              <h1 {...introItem(1)}>{t("Help build civic information for your community", "Ayuda a construir información cívica para tu comunidad")}</h1>
              <p className="partnership-lede" {...introItem(2)}>
                {t("Citizai is free and open source. It gets better when people who know their communities pitch in. Pick something below, or write to us.",
                   "Citizai es gratuito y de código abierto. Mejora cuando quienes conocen sus comunidades aportan. Elige algo de la lista o escríbenos.")}
              </p>
            </div>
          </section>

          <section className="partnership-audiences" {...introItem(3)} aria-labelledby="help-wanted-title">
            <div className="partnership-section-heading">
              <div>
                <span className="partnership-kicker">{t("HELP WANTED", "SE BUSCA AYUDA")}</span>
                <h2 id="help-wanted-title">{t("What we need help with", "En qué necesitamos ayuda")}</h2>
              </div>
              <p>{data?.available && data.boardUrl
                ? <a href={data.boardUrl} target="_blank" rel="noopener noreferrer">{t("Tracked publicly on Trello", "Seguimiento público en Trello")}</a>
                : t("Pick one and we'll reply by email.", "Elige una y te responderemos por correo.")}</p>
            </div>
            {data === null ? (
              <p role="status" className="partnership-lede">{t("Loading tasks…", "Cargando tareas…")}</p>
            ) : tasks.length ? (
              <div className="partnership-audience-list" data-testid="help-tasks">
                {tasks.map((task, index) => (
                  <a key={task.id} href={mail(`Citizai: I can help with "${task.title}"`)} className="partnership-audience-card">
                    <span className="audience-count">{String(index + 1).padStart(2, "0")}</span>
                    <span className="audience-icon"><HandHelping aria-hidden="true" /></span>
                    <span className="audience-copy">
                      {task.skills && <span className="partnership-kicker">{task.skills}</span>}
                      <strong lang="en">{task.title}</strong>
                      {task.summary && <span className="audience-summary" lang="en">{task.summary}</span>}
                    </span>
                    <ArrowRight className="audience-arrow" aria-hidden="true" />
                    <span className="sr-only">{t("Offer to help by email", "Ofrecer ayuda por correo")}</span>
                  </a>
                ))}
              </div>
            ) : (
              <section className="partnership-next">
                <h2>{t("Tell us what you'd like to help with.", "Cuéntanos en qué te gustaría ayudar.")}</h2>
                <a href={mail("Citizai: I'd like to help")} className="partnership-button partnership-button-primary" data-variant="default">
                  {t("Write to us", "Escríbenos")} <ArrowRight aria-hidden="true" />
                </a>
              </section>
            )}
          </section>

          <section className="partnership-audiences" aria-labelledby="donate-title">
            <div className="partnership-section-heading">
              <div>
                <span className="partnership-kicker">{t("DONATE", "DONA")}</span>
                <h2 id="donate-title">{t("Support the makers", "Apoya a quienes lo hacen")}</h2>
              </div>
              <p>{t("Citizai is free. If you'd like to contribute, give to the organizations that build it.", "Citizai es gratuito. Si quieres contribuir, dona a las organizaciones que lo crean.")}</p>
            </div>
            <div className="partnership-audience-list" data-testid="donate-links">
              {donate.map(({ href, name, kicker, summary }, index) => (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="partnership-audience-card">
                  <span className="audience-count">{String(index + 1).padStart(2, "0")}</span>
                  <span className="audience-icon"><Heart aria-hidden="true" /></span>
                  <span className="audience-copy">
                    <span className="partnership-kicker">{kicker}</span>
                    <strong>{t(`Donate to ${name}`, `Dona a ${name}`)}</strong>
                    <span className="audience-summary">{summary}</span>
                  </span>
                  <ExternalLink className="audience-arrow" aria-hidden="true" />
                  <span className="sr-only">{t("(opens in a new tab)", "(se abre en una pestaña nueva)")}</span>
                </a>
              ))}
            </div>
          </section>

          <section className="partnership-audiences" aria-labelledby="other-ways-title">
            <div className="partnership-section-heading">
              <div>
                <span className="partnership-kicker">{t("MORE WAYS", "MÁS FORMAS")}</span>
                <h2 id="other-ways-title">{t("Other ways to help", "Otras formas de ayudar")}</h2>
              </div>
            </div>
            <div className="partnership-audience-list">
              {otherWays.map(({ href, icon: Icon, kicker, title, summary }, index) => (
                <Link key={href} href={href} className="partnership-audience-card">
                  <span className="audience-count">{String(index + 1).padStart(2, "0")}</span>
                  <span className="audience-icon"><Icon aria-hidden="true" /></span>
                  <span className="audience-copy">
                    <span className="partnership-kicker">{kicker}</span>
                    <strong>{title}</strong>
                    <span className="audience-summary">{summary}</span>
                  </span>
                  <ArrowRight className="audience-arrow" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

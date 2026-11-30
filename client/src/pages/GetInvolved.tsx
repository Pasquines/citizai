import { useEffect, useState } from "react"
import { Link } from "wouter"
import { ArrowRight, Mail, ExternalLink } from "lucide-react"
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png"
import { useAuthLanguage } from "@/components/auth/auth-language"
import { SiteSettingsMenu } from "@/components/SiteSettingsMenu"
import { SiteFooter } from "@/components/SiteFooter"
import { introItem } from "@/lib/page-motion"

type HelpTask = { id: string; title: string; skills: string; summary: string; url: string }
type HelpResponse = { available: boolean; tasks: HelpTask[]; boardUrl: string }

const CONTACT = "context@pasquines.us"
const offerHelp = (title: string) =>
  `mailto:${CONTACT}?subject=${encodeURIComponent(`Citizai: I can help with "${title}"`)}`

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

  return (
    <div className="min-h-screen bg-background" lang={language}>
      <header className="sticky top-0 z-50 border-b bg-background/90 backdrop-blur">
        <div className="container mx-auto flex items-center justify-between px-4 py-3" {...introItem(0, "fade")}>
          <Link href="/" className="flex min-h-11 items-center gap-2" aria-label={t("Citizai home", "Inicio de Citizai")}>
            <img src={citizaiIcon} alt="" className="h-7 w-7 dark:invert" />
            <span className="text-xl font-bold">Citizai</span>
          </Link>
          <nav aria-label={t("Main navigation", "Navegación principal")} className="citizai-public-nav flex items-center gap-2 sm:gap-4">
            <Link href="/about" className="inline-flex min-h-11 items-center px-2 text-sm font-medium hover:text-primary">{t("About", "Acerca de")}</Link>
            <Link href="/partners" className="inline-flex min-h-11 items-center px-2 text-sm font-medium hover:text-primary">{t("Partners", "Alianzas")}</Link>
            <SiteSettingsMenu />
          </nav>
        </div>
      </header>

      <main id="get-involved-main" className="container mx-auto max-w-5xl px-4 py-14 sm:py-20" data-motion-page>
        <section className="max-w-3xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-secondary dark:text-blue-300" {...introItem(0)}>
            {t("Get involved", "Participa")}
          </p>
          <h1 className="mb-5 text-4xl font-bold leading-tight sm:text-5xl" {...introItem(1)}>
            {t("Help build civic information for ", "Ayuda a construir información cívica para ")}
            <span className="text-primary citizai-intro-mark">{t("your community", "tu comunidad")}</span>
          </h1>
          <p className="text-lg text-muted-foreground" {...introItem(2)}>
            {t(
              "Citizai is free and open source. It gets better when people who know their communities pitch in. Pick something below, or write to us.",
              "Citizai es gratuito y de código abierto. Mejora cuando quienes conocen sus comunidades aportan. Elige algo de la lista o escríbenos.",
            )}
          </p>
        </section>

        <section className="mt-14" aria-labelledby="help-wanted-title" {...introItem(3)}>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 id="help-wanted-title" className="text-2xl font-bold">{t("What we need help with", "En qué necesitamos ayuda")}</h2>
            {data?.available && data.boardUrl && (
              <a href={data.boardUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-secondary underline-offset-4 hover:underline dark:text-blue-300">
                {t("See the full board on Trello", "Ver el tablero completo en Trello")}<ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
          {language === "es" && data?.tasks?.length ? (
            <p className="mb-4 text-sm text-muted-foreground">Las tareas están escritas en inglés.</p>
          ) : null}

          {data === null ? (
            <p role="status" className="text-muted-foreground">{t("Loading tasks…", "Cargando tareas…")}</p>
          ) : data.tasks?.length ? (
            <ul className="grid gap-4 sm:grid-cols-2" data-testid="help-tasks">
              {data.tasks.map(task => (
                <li key={task.id} className="flex flex-col rounded-xl border bg-card p-5">
                  {task.skills && (
                    <span className="mb-3 self-start rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{task.skills}</span>
                  )}
                  <h3 className="mb-2 text-lg font-semibold" lang="en">{task.title}</h3>
                  {task.summary && <p className="mb-4 text-sm text-muted-foreground" lang="en">{task.summary}</p>}
                  <div className="mt-auto flex flex-wrap gap-3">
                    <a href={offerHelp(task.title)} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-secondary px-4 text-sm font-medium uppercase tracking-[0.06em] text-secondary-foreground hover:bg-primary">
                      <Mail className="h-4 w-4" aria-hidden="true" />{t("Offer to help", "Ofrecer ayuda")}
                    </a>
                    <a href={task.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 px-1 text-sm font-medium hover:text-secondary">
                      {t("Details", "Detalles")}<span className="sr-only"> {t("on Trello", "en Trello")}</span><ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border bg-card p-6">
              <p className="mb-4 text-muted-foreground">
                {t("The task list isn't available right now. Tell us what you'd like to help with.", "La lista de tareas no está disponible ahora. Cuéntanos en qué te gustaría ayudar.")}
              </p>
              <a href={`mailto:${CONTACT}?subject=${encodeURIComponent("Citizai: I'd like to help")}`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-secondary px-4 text-sm font-medium uppercase tracking-[0.06em] text-secondary-foreground hover:bg-primary">
                <Mail className="h-4 w-4" aria-hidden="true" />{t("Write to us", "Escríbenos")}
              </a>
            </div>
          )}
        </section>

        <section className="mt-16 rounded-2xl bg-secondary p-8 text-secondary-foreground" aria-labelledby="other-ways-title">
          <h2 id="other-ways-title" className="mb-6 text-2xl font-bold">{t("Other ways to help", "Otras formas de ayudar")}</h2>
          <ul className="grid gap-6 sm:grid-cols-3">
            <li>
              <h3 className="mb-1 font-semibold">{t("Use it and tell us", "Úsalo y cuéntanos")}</h3>
              <p className="mb-2 text-sm opacity-85">{t("Sign up, follow your area and report what's missing.", "Regístrate, sigue tu zona y avísanos qué falta.")}</p>
              <Link href="/sign-up" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">{t("Create an account", "Crear una cuenta")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </li>
            <li>
              <h3 className="mb-1 font-semibold">{t("Partner with us", "Colabora con nosotros")}</h3>
              <p className="mb-2 text-sm opacity-85">{t("Newsrooms, governments and civic groups can share information through Citizai.", "Medios, gobiernos y grupos cívicos pueden compartir información a través de Citizai.")}</p>
              <Link href="/partners" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">{t("See partnerships", "Ver colaboraciones")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </li>
            <li>
              <h3 className="mb-1 font-semibold">{t("Spread the word", "Corre la voz")}</h3>
              <p className="mb-2 text-sm opacity-85">{t("Share Citizai with someone who wants to keep up with civic life.", "Comparte Citizai con alguien que quiera estar al día con la vida cívica.")}</p>
              <Link href="/about" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">{t("About Citizai", "Acerca de Citizai")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </li>
          </ul>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

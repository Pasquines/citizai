import { useEffect, useState } from "react"
import { Link } from "wouter"
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png"
import { useAuthLanguage } from "@/components/auth/auth-language"

type Chamber = { id: string; name: string; status: "In Session" | "Adjourned" | "Unknown"; sourceUrl: string }

const REPO = "https://github.com/Pasquines/citizai"
/** Flip to true once the repository and docs are public (launch day, Dec. 1). */
export const OPEN_SOURCE_LIVE = false

/** Shared public footer: a live "who's in session" strip from official sources,
 *  then ballot-style link lists where each oval fills in on hover. */
export function SiteFooter({ mapCredit = false }: { mapCredit?: boolean }) {
  const language = useAuthLanguage()
  const t = (en: string, es: string) => language === "es" ? es : en
  const [chambers, setChambers] = useState<Chamber[] | null>(null)

  useEffect(() => {
    let live = true
    fetch("/api/legislative-status")
      .then(response => response.ok ? response.json() : [])
      .then(data => { if (live && Array.isArray(data)) setChambers(data) })
      .catch(() => { if (live) setChambers([]) })
    return () => { live = false }
  }, [])

  const statusLabel = (status: Chamber["status"]) => status === "In Session"
    ? t("In session", "En sesión")
    : status === "Adjourned" ? t("Adjourned", "En receso") : t("Not confirmed", "Sin confirmar")
  const chamberName = (name: string) => language === "es"
    ? name.replace("U.S. Senate", "Senado de EE. UU.").replace("U.S. House", "Cámara de EE. UU.")
        .replace("PR Senate", "Senado de PR").replace("PR House", "Cámara de PR")
    : name

  const groups: Array<{ title: string; links: Array<{ label: string; href: string; external?: boolean }> }> = [
    { title: "Citizai", links: [
      { label: t("Home", "Inicio"), href: "/" },
      { label: t("About", "Acerca de"), href: "/about" },
      { label: t("Get involved", "Participa"), href: "/get-involved" },
      { label: t("Sign in", "Iniciar sesión"), href: "/sign-in" },
    ] },
    { title: t("Partner with us", "Colabora"), links: [
      { label: t("Newsrooms", "Medios"), href: "/partners/newsrooms" },
      { label: t("Governments", "Gobiernos"), href: "/partners/governments" },
      { label: t("Civic organizations", "Organizaciones cívicas"), href: "/partners/civic-organizations" },
      { label: t("Developers", "Desarrolladores"), href: "/partners/developers" },
      { label: t("Funders", "Financiadores"), href: "/partners/funders" },
      { label: t("All partnerships", "Todas las colaboraciones"), href: "/partners" },
    ] },
    ...(OPEN_SOURCE_LIVE ? [{ title: t("Open source", "Código abierto"), links: [
      { label: t("Source code", "Código fuente"), href: REPO, external: true },
      { label: t("Documentation", "Documentación"), href: "https://pasquines.github.io/citizai/", external: true },
      { label: t("Report a problem", "Reportar un problema"), href: `${REPO}/issues`, external: true },
      { label: t("MIT License", "Licencia MIT"), href: `${REPO}/blob/main/LICENSE`, external: true },
    ] }] : []),
  ]

  return (
    <footer className="citizai-footer" lang={language}>
      <div className="citizai-footer-inner">
        <section className="citizai-footer-status" aria-labelledby="footer-status-title">
          <h2 id="footer-status-title">{t("Who's in session", "Quién está en sesión")}</h2>
          {chambers === null ? (
            <p className="citizai-footer-muted" role="status">{t("Checking official sources…", "Consultando fuentes oficiales…")}</p>
          ) : chambers.length === 0 ? (
            <p className="citizai-footer-muted">{t("Session status isn't available right now.", "El estado de las sesiones no está disponible ahora.")}</p>
          ) : (
            <ul>
              {chambers.map(chamber => (
                <li key={chamber.id}>
                  <a href={chamber.sourceUrl} target="_blank" rel="noopener noreferrer" data-status={chamber.status}>
                    <span className="citizai-footer-dot" aria-hidden="true" />
                    <span className="citizai-footer-chamber">{chamberName(chamber.name)}</span>
                    <span className="citizai-footer-state">{statusLabel(chamber.status)}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="citizai-footer-muted">{t("Linked to each chamber's official website. Shown only when official evidence is fresh.", "Enlazado al sitio oficial de cada cámara. Solo se muestra cuando la evidencia oficial es reciente.")}</p>
        </section>

        <div className="citizai-footer-grid">
          <div className="citizai-footer-brand">
            <Link href="/" className="citizai-footer-logo" aria-label={t("Citizai home", "Inicio de Citizai")}>
              <img src={citizaiIcon} alt="" />
              <span>Citizai</span>
            </Link>
            <p>{t("Civic life, in one calm place.", "La vida cívica, en un solo lugar tranquilo.")}</p>
            <p className="citizai-footer-muted">{t("Free and open source. Made by Pasquines with Opsin.", "Gratuito y de código abierto. Creado por Pasquines junto a Opsin.")}</p>
            {!OPEN_SOURCE_LIVE && <p className="citizai-footer-muted">{t("Source code and docs open Dec. 1.", "El código y la documentación abren el 1 de diciembre.")}</p>}
          </div>
          {groups.map(group => (
            <nav key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              <ul className="citizai-footer-ballot">
                {group.links.map(link => (
                  <li key={link.href}>
                    {link.external
                      ? <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
                      : <Link href={link.href}>{link.label}</Link>}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="citizai-footer-base">
          <span>© {new Date().getFullYear()} Citizai</span>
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
    </footer>
  )
}

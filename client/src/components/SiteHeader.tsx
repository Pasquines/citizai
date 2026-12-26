import { useEffect, useState } from "react"
import { Link, useLocation } from "wouter"
import { Menu } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { rememberReadingLanguage, useAuthLanguage } from "@/components/auth/auth-language"
import { SiteBrand } from "@/components/SiteBrand"
import { SiteSettingsMenu } from "@/components/SiteSettingsMenu"
import { transitionLanguage } from "@/lib/page-motion"

/** True once the page has scrolled, so the header can turn solid instead of sitting over the text. */
function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > threshold)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [threshold])
  return scrolled
}

/** The one public header: same wordmark, same links in the same order, on every page. */
export function SiteHeader({ transparent = false }: { transparent?: boolean }) {
  const language = useAuthLanguage()
  const [path, navigate] = useLocation()
  const t = (en: string, es: string) => language === "es" ? es : en
  const links = [
    { href: "/about", label: t("About", "Acerca de") },
    { href: "/partners", label: t("Partners", "Alianzas") },
    { href: "/get-involved", label: t("Get involved", "Participa") },
  ]
  const current = (href: string) => path === href || path.startsWith(`${href}/`)
  const scrolled = useScrolled()
  const other = language === "es" ? "en" : "es"

  // Screen readers read the page in the language it's shown in.
  useEffect(() => {
    const html = document.documentElement
    const previous = html.lang
    html.lang = language
    return () => { html.lang = previous }
  }, [language])

  return (
    <header
      className={`citizai-site-header sticky top-0 z-50 ${scrolled ? "citizai-site-header--solid" : transparent ? "" : "border-b bg-background/90 backdrop-blur"}`}
      data-scrolled={scrolled ? "true" : undefined}
    >
      <div className="citizai-site-header-inner flex items-center justify-between gap-4 py-3">
        <SiteBrand label={t("Citizai home", "Inicio de Citizai")} />
        <nav aria-label={t("Main navigation", "Navegación principal")} className="citizai-public-nav flex items-center gap-1 sm:gap-3">
          {links.map(link => (
            <Link key={link.href} href={link.href} aria-current={current(link.href) ? "page" : undefined}
              className="hidden min-h-11 items-center px-2 text-sm font-medium text-foreground hover:text-secondary aria-[current=page]:text-primary md:inline-flex">
              {link.label}
            </Link>
          ))}
          <Popover>
            <PopoverTrigger className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md md:hidden" aria-label={t("Menu", "Menú")} data-testid="button-site-menu">
              <Menu className="h-5 w-5" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-56 p-2">
              <nav aria-label={t("Main navigation", "Navegación principal")} className="flex flex-col">
                {links.map(link => (
                  <Link key={link.href} href={link.href} aria-current={current(link.href) ? "page" : undefined}
                    className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium uppercase tracking-[0.06em] hover:bg-accent aria-[current=page]:text-primary">
                    {link.label}
                  </Link>
                ))}
              </nav>
            </PopoverContent>
          </Popover>
          <button
            type="button"
            lang={other}
            onClick={() => transitionLanguage(() => rememberReadingLanguage(other))}
            className="citizai-language-toggle inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 text-sm font-medium"
            data-testid="button-language-toggle"
          >
            {/* The name starts with what's on screen ("ES" or "Español"), then says what it does. */}
            <span className="sm:hidden">{other.toUpperCase()}</span>
            <span className="hidden sm:inline">{other === "es" ? "Español" : "English"}</span>
            <span className="sr-only">{other === "es" ? ": ver en español" : ": view in English"}</span>
          </button>
          <SiteSettingsMenu />
          <Button onClick={() => navigate("/sign-in")} data-testid="button-login">{t("Sign in", "Entrar")}</Button>
        </nav>
      </div>
    </header>
  )
}

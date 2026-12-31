import { Settings2, Sun, Moon, Monitor } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useTheme } from "@/components/ThemeProvider"
import { rememberReadingLanguage, useAuthLanguage, useReadingLanguage } from "@/components/auth/auth-language"
import { readingLanguages, isMachineTranslatedLanguage } from "@shared/languages"
import { transitionLanguage } from "@/lib/page-motion"
import { ReduceMotionControl } from "@/components/motion/ReduceMotionControl"
import { InstallAppControl } from "@/components/InstallAppControl"
import { TextSizeControl } from "@/components/text-size/TextSizeControl"

/**
 * One place for site settings on public pages: language, appearance, text size and motion.
 * Signed-in people find the same settings together in Settings.
 */
export function SiteSettingsMenu({ className = "" }: { className?: string }) {
  const language = useAuthLanguage()
  const reading = useReadingLanguage()
  const { theme, setTheme } = useTheme()
  const t = (en: string, es: string) => language === "es" ? es : en
  const themes = [
    { value: "light", label: t("Light", "Claro"), Icon: Sun },
    { value: "dark", label: t("Dark", "Oscuro"), Icon: Moon },
    { value: "system", label: t("System", "Sistema"), Icon: Monitor },
  ] as const

  return (
    <Popover>
      <PopoverTrigger
        className={`citizai-site-settings-trigger inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-2 text-sm font-medium uppercase tracking-[0.06em] ${className}`}
        aria-label={`${t("Site settings", "Ajustes del sitio")}, ${reading.toUpperCase()}: ${t("language, appearance, text size and motion", "idioma, apariencia, tamaño del texto y movimiento")}`}
        data-testid="button-site-settings"
      >
        <Settings2 className="h-4 w-4" aria-hidden="true" />
        <span translate="no" className="hidden sm:inline">{reading.toUpperCase()}</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-5" lang={language}>
        <h2 className="text-sm font-semibold uppercase tracking-[0.06em]">{t("Site settings", "Ajustes del sitio")}</h2>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">{t("Language", "Idioma")}</legend>
          <div className="citizai-segmented citizai-segmented-grid" role="group" translate="no">
            {readingLanguages.map(option => (
              <button key={option.code} type="button" lang={option.code} aria-pressed={reading === option.code}
                onClick={() => transitionLanguage(() => rememberReadingLanguage(option.code))} data-testid={`site-settings-language-${option.code}`}>
                {option.nativeName}
              </button>
            ))}
          </div>
          {isMachineTranslatedLanguage(reading) && (
            <p className="text-xs text-muted-foreground">
              {t("Pages, stories and AI answers are machine-translated and may contain errors. A page's first translation can take a few seconds.",
                 "Las páginas, noticias y respuestas de IA se traducen automáticamente y pueden contener errores. La primera traducción de una página puede tardar unos segundos.")}
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">{t("Appearance", "Apariencia")}</legend>
          <div className="citizai-segmented" role="group">
            {themes.map(({ value, label, Icon }) => (
              <button key={value} type="button" aria-pressed={theme === value} onClick={() => setTheme(value)}
                data-testid={`site-settings-theme-${value}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />{label}
              </button>
            ))}
          </div>
        </fieldset>

        <TextSizeControl />
        <ReduceMotionControl />
        <InstallAppControl spanish={language === "es"} />
      </PopoverContent>
    </Popover>
  )
}

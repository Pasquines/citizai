import { Settings2, Sun, Moon, Monitor } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useTheme } from "@/components/ThemeProvider"
import { rememberAuthLanguage, useAuthLanguage } from "@/components/auth/auth-language"
import { ReduceMotionControl } from "@/components/motion/ReduceMotionControl"

/**
 * One place for site settings on public pages: language, appearance and motion.
 * Signed-in people find the same settings together in Settings.
 */
export function SiteSettingsMenu({ className = "" }: { className?: string }) {
  const language = useAuthLanguage()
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
        aria-label={t("Site settings: language, appearance and motion", "Ajustes del sitio: idioma, apariencia y movimiento")}
        data-testid="button-site-settings"
      >
        <Settings2 className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{language === "es" ? "ES" : "EN"}</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-5" lang={language}>
        <h2 className="text-sm font-semibold uppercase tracking-[0.06em]">{t("Site settings", "Ajustes del sitio")}</h2>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">{t("Language", "Idioma")}</legend>
          <div className="citizai-segmented" role="group">
            {(["en", "es"] as const).map(code => (
              <button key={code} type="button" lang={code} aria-pressed={language === code}
                onClick={() => rememberAuthLanguage(code)} data-testid={`site-settings-language-${code}`}>
                {code === "en" ? "English" : "Español"}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {t("Samoan and Chamorro are available after you sign in.", "El samoano y el chamorro están disponibles al iniciar sesión.")}
          </p>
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

        <ReduceMotionControl />
      </PopoverContent>
    </Popover>
  )
}

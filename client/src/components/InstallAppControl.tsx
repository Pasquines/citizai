import { useEffect, useState } from "react"
import { Download } from "lucide-react"
import { canInstall, isIosBrowser, onInstallChange, promptInstall } from "@/lib/pwa"

/** "Install Citizai" when the browser offers it; on iPhone and iPad, how to add it from Safari. */
export function InstallAppControl({ spanish = false }: { spanish?: boolean }) {
  const [available, setAvailable] = useState(canInstall())
  useEffect(() => onInstallChange(() => setAvailable(canInstall())), [])
  const t = (en: string, es: string) => spanish ? es : en
  if (available) {
    return (
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t("App", "Aplicación")}</legend>
        <button type="button" onClick={() => void promptInstall()} data-testid="button-install-app"
          className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-medium">
          <Download className="h-4 w-4" aria-hidden="true" />
          {t("Install Citizai", "Instalar Citizai")}
        </button>
      </fieldset>
    )
  }
  if (isIosBrowser()) {
    return (
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t("App", "Aplicación")}</legend>
        <p className="text-xs text-muted-foreground" data-testid="text-install-ios">
          {t("To add Citizai to your home screen, tap Share in Safari, then Add to Home Screen.",
             "Para añadir Citizai a tu pantalla de inicio, toca Compartir en Safari y luego Añadir a pantalla de inicio.")}
        </p>
      </fieldset>
    )
  }
  return null
}

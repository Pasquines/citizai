import { useId } from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useAuthLanguage } from "@/components/auth/auth-language";
import { useMotionPreference } from "./MotionProvider";

export function ReduceMotionControl({ compact = false }: { compact?: boolean }) {
  const id = useId();
  const language = useAuthLanguage();
  const t = (en: string, es: string) => language === "es" ? es : en;
  const { preferred, deviceReduced, saving, error, loadError, browserError, ready, setPreferred } = useMotionPreference();
  return <div className={`citizai-motion-control${compact ? " citizai-motion-control-compact" : ""}`}>
    <div className="flex min-h-11 items-center justify-between gap-4">
      <label htmlFor={id} className="cursor-pointer text-sm font-medium">
        {t("Reduce motion", "Reducir movimiento")}
      </label>
      <Switch id={id} checked={preferred} disabled={saving || !ready} onCheckedChange={setPreferred}
        aria-describedby={`${id}-description`} data-testid="toggle-reduce-motion" />
    </div>
    <p id={`${id}-description`} className="text-xs leading-relaxed opacity-80">
      {deviceReduced
        ? t("Your device already requests reduced motion. That setting always takes priority.", "Tu dispositivo ya solicita reducir el movimiento. Esa preferencia siempre tiene prioridad.")
        : t("Turn off movement and transitions. Your device’s accessibility setting is always respected.", "Desactiva el movimiento y las transiciones. Siempre se respeta la preferencia de accesibilidad de tu dispositivo.")}
    </p>
    {(error || loadError || browserError) && <div role="alert" className="mt-2 text-sm">
      <p>{browserError
        ? t("This browser couldn’t save the setting. Your choice applies for this visit only.", "Este navegador no pudo guardar la preferencia. Tu elección solo se aplica durante esta visita.")
        : error
        ? t("Couldn’t save your account setting. Reduced motion stays on for this visit; try again.", "No se pudo guardar la preferencia en tu cuenta. El movimiento sigue reducido durante esta visita; inténtalo de nuevo.")
        : t("Couldn’t load your account setting. Using this browser’s preference.", "No se pudo cargar la preferencia de tu cuenta. Se está usando la de este navegador.")}</p>
      <Button type="button" variant="outline" className="mt-2 min-h-11" disabled={saving}
        onClick={() => setPreferred(preferred)}>{t("Try again", "Reintentar")}</Button>
    </div>}
    {saving && <span role="status" className="sr-only">{t("Saving preference", "Guardando preferencia")}</span>}
  </div>;
}

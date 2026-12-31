import { useEffect, useState } from "react"
import { useAuthLanguage } from "@/components/auth/auth-language"
import { onTextSizeChange, readTextSize, setTextSize, type TextSize } from "@/lib/text-size"

/** Text size: Default, Large or Larger, for this device. Sits with the language, appearance and motion settings. */
export function TextSizeControl() {
  const language = useAuthLanguage()
  const t = (en: string, es: string) => language === "es" ? es : en
  const [size, setSize] = useState<TextSize>(() => readTextSize())
  useEffect(() => onTextSizeChange(setSize), [])
  const options: Array<{ value: TextSize; label: string; sample: string }> = [
    { value: "default", label: t("Default", "Normal"), sample: "text-sm" },
    { value: "large", label: t("Large", "Grande"), sample: "text-base" },
    { value: "larger", label: t("Larger", "Más grande"), sample: "text-lg" },
  ]
  return (
    <fieldset data-testid="text-size-control">
      <legend className="mb-2 text-sm font-medium">{t("Text size", "Tamaño del texto")}</legend>
      <div className="citizai-segmented" role="group">
        {options.map(option => (
          <button key={option.value} type="button" aria-pressed={size === option.value} onClick={() => setTextSize(option.value)}
            data-testid={`text-size-${option.value}`}>
            <span aria-hidden="true" className={`${option.sample} font-semibold leading-none`}>A</span>{option.label}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{t("Saved on this device.", "Se guarda en este dispositivo.")}</p>
    </fieldset>
  )
}

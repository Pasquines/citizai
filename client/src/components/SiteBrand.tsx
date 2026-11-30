import { Link } from "wouter"
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png"

/** The one Citizai wordmark used in every header, so pages can't drift apart. */
export function SiteBrand({ label = "Citizai home", className = "" }: { label?: string; className?: string }) {
  return (
    <Link href="/" aria-label={label} className={`citizai-brand flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap ${className}`}>
      <img src={citizaiIcon} alt="" className="h-7 w-7 dark:invert" />
      <span translate="no" className="font-sans text-xl font-bold text-black dark:text-white">Citizai</span>
    </Link>
  )
}

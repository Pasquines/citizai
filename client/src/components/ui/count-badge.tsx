import * as React from "react"
import { cn } from "@/lib/utils"
import "./count-badge.css"

export interface CountBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  count: number
  floating?: boolean
  showZero?: boolean
  /** "alert" (filled) is for unread items that need attention; "quiet" is a plain total. */
  tone?: "alert" | "quiet"
}

export function CountBadge({
  count,
  className,
  floating = false,
  showZero = false,
  tone = "alert",
  "aria-label": ariaLabel,
  ...props
}: CountBadgeProps) {
  if (count < 0 || (count === 0 && !showZero)) return null

  const label = count > 99 ? "99+" : String(count)

  return (
    <span
      className={cn("count-badge", tone === "quiet" && "count-badge--quiet", floating && "count-badge--floating", className)}
      role={count > 99 ? "img" : undefined}
      aria-label={ariaLabel ?? (count > 99 ? String(count) : undefined)}
      {...props}
    >
      <span key={count} className="count-badge__label">
        {label}
      </span>
    </span>
  )
}

export default CountBadge

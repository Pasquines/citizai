import { useState } from "react"

/** The publisher's site icon, served through our own server so readers aren't tracked. Decorative. */
export function SourceFavicon({ url, className = "h-4 w-4" }: { url: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  let host = ""
  try { host = new URL(url).hostname.replace(/^www\./, "") } catch { /* no icon */ }
  if (!host || failed) return null
  return (
    <img
      src={`/api/favicon?domain=${encodeURIComponent(host)}`}
      alt=""
      aria-hidden="true"
      width={16}
      height={16}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`${className} shrink-0 rounded-[3px] object-contain`}
    />
  )
}

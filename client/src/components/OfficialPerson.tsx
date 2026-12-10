import type { ReactNode } from "react"
import { Globe, Mail, Phone, UserRound } from "lucide-react"

// One official in a local-government card: initials, name, party badge, role, and contact icons.

export type Party = { short: string; name: string; color: string | null }

const channel = (hex: string, i: number) => {
  const v = parseInt(hex.slice(i, i + 2), 16) / 255
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const luminance = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
const INK_DARK = "#000000"

/** White or black text on a party color, whichever contrasts more. One of the two always reaches 4.5:1 (WCAG AA). */
export function badgeInk(hex: string) {
  const bg = luminance(hex)
  return contrast(bg, luminance("#FFFFFF")) >= contrast(bg, luminance(INK_DARK)) ? "#FFFFFF" : INK_DARK
}

export function PartyBadge({ party }: { party: Party }) {
  const style = party.color ? { backgroundColor: party.color, color: badgeInk(party.color) } : undefined
  return (
    <span
      className={`inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-bold leading-none tracking-wide ${party.color ? "" : "border border-border bg-muted text-foreground"}`}
      style={style}
      title={party.name}
      data-testid="party-badge"
    >
      <span aria-hidden="true">{party.short}</span>
      <span className="sr-only">{party.name}</span>
    </span>
  )
}

/** "Carlos ‘Johnny’ Méndez Núñez" → "CN": first and last words, skipping nicknames in quotes or parentheses. */
export function initials(name: string) {
  const words = name.split(/\s+/).filter(w => /^[\p{L}]/u.test(w) && !/^[‘'"“(]/.test(w))
  const first = words[0]?.[0] ?? ""
  const last = words.length > 1 ? words[words.length - 1][0] : ""
  return (first + last).toUpperCase()
}

const iconLink =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-[#0A3161] hover:border-[#0A3161] hover:bg-[#0A3161] hover:text-white dark:text-blue-300 dark:hover:text-white"

function IconLink({ href, label, external, children }: { href: string; label: string; external?: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      aria-label={label}
      title={label}
      className={iconLink}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  )
}

export default function OfficialPerson({
  name, role, party, email, phone, url, website, avatarText,
}: {
  name: string
  /** Replaces the initials, e.g. for a vacant seat. */
  avatarText?: string
  role: string
  party?: Party | null
  email?: string | null
  phone?: string | null
  url?: string | null
  website?: { href: string; label: string } | null
}) {
  const hasActions = !!(email || phone || url || website)
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md bg-muted/30 p-3" data-testid="official-person">
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0A3161] text-sm font-semibold text-white"
        aria-hidden="true"
      >
        {avatarText ?? initials(name)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
          <span>{name}</span>
          {party && <PartyBadge party={party} />}
        </p>
        <p className="text-muted-foreground">{role}</p>
      </div>
      {hasActions && (
        <div className="flex basis-full gap-2 pl-14 sm:basis-auto sm:pl-0">
          {email && (
            <IconLink href={`mailto:${email}`} label={`Email ${name}: ${email}`}>
              <Mail className="h-4 w-4" aria-hidden="true" />
            </IconLink>
          )}
          {phone && (
            <IconLink href={`tel:${phone.split("/")[0].replace(/[^\d+]/g, "")}`} label={`Call ${name}: ${phone}`}>
              <Phone className="h-4 w-4" aria-hidden="true" />
            </IconLink>
          )}
          {url && (
            <IconLink href={url} label={`${name}'s official profile (opens in a new tab)`} external>
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </IconLink>
          )}
          {website && (
            <IconLink href={website.href} label={`${website.label} (opens in a new tab)`} external>
              <Globe className="h-4 w-4" aria-hidden="true" />
            </IconLink>
          )}
        </div>
      )}
    </div>
  )
}

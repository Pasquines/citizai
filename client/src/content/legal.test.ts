// @vitest-environment node
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { LEGAL, LEGAL_EFFECTIVE_DATE, inlineParts, plainText } from "./legal"

const shape = (blocks: typeof LEGAL.privacy.en.blocks) => blocks.map(block =>
  "h" in block ? "h" : "p" in block ? "p" : "ul" in block ? `ul${block.ul.length}` : `table${block.table.rows.length}`)

describe("privacy policy and terms", () => {
  it("has a real effective date", () => {
    expect(LEGAL_EFFECTIVE_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(Number.isNaN(new Date(LEGAL_EFFECTIVE_DATE).getTime())).toBe(false)
  })

  it.each(["privacy", "terms"] as const)("the Spanish %s matches the English section by section", kind => {
    expect(shape(LEGAL[kind].es.blocks)).toEqual(shape(LEGAL[kind].en.blocks))
  })

  it("keeps the approved English wording", () => {
    const privacy = plainText(LEGAL.privacy.en)
    expect(privacy).toContain("No behavioral tracking and no third-party analytics.")
    expect(privacy).toContain("any optional profile details you've chosen to share. Results that don't depend")
    expect(privacy).toContain("go to Your data in Settings.")
    expect(privacy).not.toContain("within 30 days")
    const terms = plainText(LEGAL.terms.en)
    expect(terms).toContain("shared events are visible to other Citizai users.")
    expect(terms).toContain("Pasquines and Opsin aren't liable for losses")
    expect(terms).toContain("The Citizai name and logo belong to Pasquines and Opsin")
  })

  it("turns [text](url) and the contact address into links", () => {
    expect(inlineParts("Write to context@pasquines.us, as our [security policy](https://x.org) explains.")).toEqual([
      { text: "Write to " }, { text: "context@pasquines.us", href: "mailto:context@pasquines.us" },
      { text: ", as our " }, { text: "security policy", href: "https://x.org" }, { text: " explains." },
    ])
  })

  it("is linked from the footer and the sign-up screens", () => {
    const footer = readFileSync("client/src/components/SiteFooter.tsx", "utf8")
    expect(footer).toContain('href: "/privacy"')
    expect(footer).toContain('href: "/terms"')
    expect(readFileSync("client/src/pages/Landing.tsx", "utf8")).toContain("<SignUpConsent")
    expect(readFileSync("client/src/App.tsx", "utf8")).toMatch(/note=\{<SignUpConsent[^>]*\/>\}>\s*<SignUp /)
  })
})

import { describe, expect, it } from "vitest"
import { helplines } from "./helplines"

describe("national helplines", () => {
  it("cites an official source for every line", () => {
    for (const line of helplines) {
      expect(line.sources.length, line.id).toBeGreaterThan(0)
      for (const url of line.sources) expect(url, line.id).toMatch(/^https:\/\//)
    }
  })

  it("dials the number it shows", () => {
    for (const line of helplines) {
      for (const contact of line.contacts) {
        if (!contact.href.startsWith("tel:+1")) continue
        const digits = contact.href.slice(6)
        expect(contact.en.replace(/\D/g, ""), `${line.id} ${contact.en}`).toContain(digits)
      }
    }
  })

  it("uses 988 for the Veterans Crisis Line", () => {
    const line = helplines.find(l => l.id === "veterans")!
    expect(line.contacts.map(c => c.href)).toContain("tel:988")
  })
})

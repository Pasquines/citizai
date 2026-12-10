import { describe, expect, it } from "vitest"
import { badgeInk, initials } from "./OfficialPerson"

const channel = (hex: string, i: number) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const lum = (hex: string) => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5)
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }

describe("party badges", () => {
  // Colors as CEE publishes them in its 2024 results.
  it.each(["#0000FF", "#EB1B24", "#009C4C", "#DD971A", "#18AEC5"])("text on %s meets WCAG AA", color => {
    expect(ratio(color, badgeInk(color))).toBeGreaterThanOrEqual(4.5)
  })
  it("uses white on PNP blue", () => expect(badgeInk("#0000FF")).toBe("#FFFFFF"))
})

describe("initials", () => {
  it("takes first and last names, skipping nicknames", () => {
    expect(initials("Carlos ‘Johnny’ Méndez Núñez")).toBe("CN")
    expect(initials("Jesús (Jerry) Márquez Rodríguez")).toBe("JR")
    expect(initials("Thomas S. Lee")).toBe("TL")
    expect(initials("Ana")).toBe("A")
  })
})

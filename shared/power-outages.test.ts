import { describe, expect, it } from "vitest"
import { outageGuideFor, outageGuides } from "./power-outages"

describe("power outage guide", () => {
  it("finds the territory from a saved location", () => {
    expect(outageGuideFor("San Juan, Puerto Rico")?.id).toBe("pr")
    expect(outageGuideFor("Charlotte Amalie, VI")?.id).toBe("vi")
    expect(outageGuideFor("Hagåtña, Guam")?.id).toBe("gu")
    expect(outageGuideFor("Saipan, MP")?.id).toBe("mp")
    expect(outageGuideFor("Pago Pago, American Samoa")?.id).toBe("as")
  })

  it("doesn't guess for other places", () => {
    for (const place of ["Silver Spring, Maryland", "Las Vegas, NV", "Rotary Park, Texas", "Kansas City, MO", ""]) {
      expect(outageGuideFor(place), place).toBeUndefined()
    }
  })

  it("cites a source for every territory", () => {
    for (const guide of outageGuides) {
      expect(guide.sources.length, guide.id).toBeGreaterThan(0)
      expect(guide.report.length, guide.id).toBeGreaterThan(0)
      for (const source of guide.sources) expect(source.url).toMatch(/^https:\/\//)
    }
  })
})

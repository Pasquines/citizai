// @vitest-environment node
import { describe, expect, it } from "vitest"
import { voterLinksFor } from "./VoterStatusModal"

describe("voter links", () => {
  it("finds the territory, DC, Maryland or Virginia", () => {
    expect(voterLinksFor("Puerto Rico")?.place).toBe("Puerto Rico")
    expect(voterLinksFor("American Samoa")?.place).toBe("American Samoa")
    expect(voterLinksFor("MD")?.place).toBe("Maryland")
    expect(voterLinksFor("Virginia")?.place).toBe("Virginia")
    expect(voterLinksFor("DC")?.place).toBe("District of Columbia")
    expect(voterLinksFor("Northern Mariana Islands")?.place).toBe("Northern Mariana Islands")
  })

  it("falls back for other places", () => {
    for (const state of ["West Virginia", "Texas", "Kansas", ""]) expect(voterLinksFor(state), state).toBeUndefined()
  })
})

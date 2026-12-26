// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen, within } from "@testing-library/react"
import { TribalNationsView, type TribalNationsResponse } from "./TribalNationsCard"

afterEach(cleanup)

type Found = Extract<TribalNationsResponse, { status: "found" }>
const virginia: Found = {
  status: "found", place: "va", state: "Virginia", located: true, basis: "town",
  areas: [{ name: "Pamunkey (state) Reservation", kind: "State reservation", tribe: "Pamunkey Indian Tribe" }],
  tribes: [{ name: "Pamunkey Indian Tribe", shortName: "Pamunkey", state: "Virginia", leader: "Kevin Brown", title: "Chief", email: null, phone: "804-000-0000", website: "https://www.pamunkey.org/" }],
  stateOnly: { names: ["Mattaponi", "Patawomeck"], source: { label: "Virginia Secretary of the Commonwealth", url: "https://www.commonwealth.virginia.gov/virginia-indians/" } },
}

describe("tribal nations card", () => {
  it("shows the area, the tribal government with its contacts, and state-only tribes, each with its source", () => {
    render(<TribalNationsView data={virginia} />)
    const areas = screen.getByTestId("tribal-areas")
    expect(within(areas).getByText("Pamunkey (state) Reservation")).toBeTruthy()
    expect(areas.textContent).toContain("State reservation · Pamunkey Indian Tribe")
    const governments = screen.getByTestId("tribal-governments")
    expect(within(governments).getByText("Tribal governments with offices in Virginia")).toBeTruthy()
    expect(within(governments).getByText("Chief Kevin Brown")).toBeTruthy()
    expect(within(governments).getByLabelText("Pamunkey Indian Tribe website (opens in a new tab)").getAttribute("href")).toBe("https://www.pamunkey.org/")
    expect(within(governments).getByText("BIA Tribal Leaders Directory").closest("a")?.getAttribute("href")).toBe("https://www.bia.gov/service/tribal-leaders-directory")
    const stateOnly = screen.getByTestId("tribal-state-only")
    expect(within(stateOnly).getByText("Recognized by Virginia only")).toBeTruthy()
    expect(within(stateOnly).getByText("Patawomeck")).toBeTruthy()
  })

  it("says plainly when there's no area, no tribal office, or the directory can't be reached", () => {
    const { rerender } = render(<TribalNationsView data={{ ...virginia, place: "md", state: "Maryland", areas: [], tribes: [], stateOnly: null }} />)
    expect(screen.getByText("The center of your town isn't in a tribal area on US Census Bureau maps.")).toBeTruthy()
    expect(screen.getByText("No tribe in the BIA directory lists an office in Maryland.")).toBeTruthy()
    rerender(<TribalNationsView data={{ ...virginia, place: "dc", state: "District of Columbia", located: false, basis: null, areas: [], tribes: null, stateOnly: null }} />)
    expect(screen.queryByTestId("tribal-areas")).toBeNull()
    expect(screen.getByText("Tribal governments with offices in DC")).toBeTruthy()
    expect(screen.getByText("Couldn't load the BIA directory right now.")).toBeTruthy()
  })
})

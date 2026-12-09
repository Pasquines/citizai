import { describe, expect, it } from "vitest"
import { civicDatesDuring } from "./WeatherAlerts"

const alert = { effective: "2026-11-02T18:00:00-04:00", expires: "2026-11-04T06:00:00-04:00" }

describe("civic dates during a weather alert", () => {
  it("lists sourced dates that fall on a covered day in the reader's place", () => {
    const dates = [
      { id: "1", title: "Election Day", date: "2026-11-03", jurisdiction: "pr" },
      { id: "2", title: "Guam holiday", date: "2026-11-03", jurisdiction: "gu" },
      { id: "3", title: "Veterans Day", date: "2026-11-11", jurisdiction: "us" },
      { id: "4", title: "Federal date", date: "2026-11-02T00:00:00Z", jurisdiction: null },
    ]
    expect(civicDatesDuring(alert, dates, "pr").map(d => d.title)).toEqual(["Election Day", "Federal date"])
  })

  it("finds nothing without a time window", () => {
    expect(civicDatesDuring({ effective: null, expires: null }, [{ id: "1", title: "X", date: "2026-11-03", jurisdiction: null }], "pr")).toEqual([])
  })
})

import { groupAlerts } from "./WeatherAlerts"

describe("grouping weather alerts", () => {
  const base = { headline: "", effective: null, instruction: "Stay out of the water.", sender: "NWS San Juan PR" }
  it("shows one entry per event and end time, with every area once", () => {
    const groups = groupAlerts([
      { ...base, id: "1", event: "Rip Current Statement", severity: "Moderate", areaDesc: "San Juan and Vicinity; Northeast", expires: "2026-12-11T05:00:00-04:00" },
      { ...base, id: "2", event: "Rip Current Statement", severity: "Moderate", areaDesc: "Vieques; Northeast", expires: "2026-12-11T05:00:00-04:00" },
      { ...base, id: "3", event: "High Surf Advisory", severity: "Severe", areaDesc: "Culebra", expires: "2026-12-10T18:00:00-04:00" },
    ])
    expect(groups).toHaveLength(2)
    expect(groups[0]).toMatchObject({ event: "Rip Current Statement", severe: false, areas: ["San Juan and Vicinity", "Northeast", "Vieques"] })
    expect(groups[1]).toMatchObject({ event: "High Surf Advisory", severe: true })
  })
})

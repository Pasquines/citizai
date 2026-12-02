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

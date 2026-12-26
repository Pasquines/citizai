// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import { browserData, clearBrowserData } from "./browser-data"

describe("browser data", () => {
  beforeEach(() => localStorage.clear())

  it("collects and clears only Citizai's keys", () => {
    localStorage.setItem("citizai-civic-notes", JSON.stringify([{ text: "Call the mayor" }]))
    localStorage.setItem("citizai-interface-language", "es")
    localStorage.setItem("other-site", "keep")
    expect(browserData()).toEqual({ "citizai-civic-notes": [{ text: "Call the mayor" }], "citizai-interface-language": "es" })
    clearBrowserData()
    expect(localStorage.getItem("citizai-civic-notes")).toBeNull()
    expect(localStorage.getItem("other-site")).toBe("keep")
  })
})

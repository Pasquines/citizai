import { afterEach, describe, expect, it, vi } from "vitest"
import { resolveLocationInput, territoryForZip } from "./zipCodeUtils"
import { locationJurisdiction } from "@shared/legislation"

describe("territory ZIPs", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("maps USPS ranges to territories", () => {
    expect(territoryForZip("00901")).toBe("pr")
    expect(territoryForZip("00725")).toBe("pr")
    expect(territoryForZip("00802")).toBe("vi")
    expect(territoryForZip("96910")).toBe("gu")
    expect(territoryForZip("96950")).toBe("mp")
    expect(territoryForZip("96799")).toBe("as")
    expect(territoryForZip("20001")).toBeNull()
  })

  it("asks the territory endpoint and uses the territory's real name", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ places: [{ "place name": "San Juan", state: "Pr" }] })))
    vi.stubGlobal("fetch", fetchMock)
    const location = await resolveLocationInput("00901")
    expect(fetchMock).toHaveBeenCalledWith("https://api.zippopotam.us/pr/00901")
    expect(location).toBe("San Juan, Puerto Rico")
    expect(locationJurisdiction(location)).toBe("pr")
  })

  it("still places a territory ZIP when the lookup fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })))
    expect(await resolveLocationInput("96799")).toBe("American Samoa")
    expect(locationJurisdiction("American Samoa")).toBe("as")
  })

  it("leaves non-ZIP input alone", async () => {
    expect(await resolveLocationInput("  Hagåtña, Guam ")).toBe("Hagåtña, Guam")
  })
})

describe("saved ZIPs", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("recognizes a bare ZIP or ZIP+4 only", async () => {
    const { isZipOnly } = await import("./zipCodeUtils")
    expect(isZipOnly("00622")).toBe(true)
    expect(isZipOnly(" 20910-1234 ")).toBe(true)
    expect(isZipOnly("Cabo Rojo, Puerto Rico")).toBe(false)
    expect(isZipOnly("Suite 00622")).toBe(false)
  })

  it("resolves a ZIP+4 by its first five digits", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ places: [{ "place name": "Cabo Rojo", state: "Pr" }] })))
    vi.stubGlobal("fetch", fetchMock)
    expect(await resolveLocationInput("00622-1234")).toBe("Cabo Rojo, Puerto Rico")
    expect(fetchMock).toHaveBeenCalledWith("https://api.zippopotam.us/pr/00622")
  })
})

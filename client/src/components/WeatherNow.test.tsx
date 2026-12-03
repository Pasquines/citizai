import { describe, expect, it } from "vitest"
import { Cloud, CloudLightning, CloudMoon, CloudRain, Moon, Sun, Thermometer } from "lucide-react"
import { weatherIcon } from "./WeatherNow"

describe("weather icon", () => {
  it("follows the NWS forecast words and time of day", () => {
    expect(weatherIcon("Isolated Rain Showers", false)).toBe(CloudRain)
    expect(weatherIcon("Chance Showers And Thunderstorms", true)).toBe(CloudLightning)
    expect(weatherIcon("Partly Cloudy", false)).toBe(CloudMoon)
    expect(weatherIcon("Mostly Cloudy", true)).toBe(Cloud)
    expect(weatherIcon("Sunny", true)).toBe(Sun)
    expect(weatherIcon("Clear", false)).toBe(Moon)
    expect(weatherIcon("Something new", true)).toBe(Thermometer)
  })
})

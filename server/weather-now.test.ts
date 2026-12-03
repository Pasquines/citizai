// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearWeatherNowCache, geocodePlace, weatherNow } from "./weather-now";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("weather now", () => {
  beforeEach(() => clearWeatherNowCache());

  it("finds the town inside the reader's state, not a same-named one elsewhere", async () => {
    const fetchMock = vi.fn(async () => json({ results: [
      { name: "Silver Spring", latitude: 40.06426, longitude: -76.43719, admin1: "Pennsylvania" },
      { name: "Silver Spring", latitude: 38.99067, longitude: -77.02609, admin1: "Maryland" },
    ] }));
    expect(await geocodePlace("Silver Spring, Maryland", fetchMock as any)).toEqual({ lat: 38.9907, lon: -77.0261 });
    expect(String(fetchMock.mock.calls[0][0])).toContain("countryCode=US");
  });

  it("needs a town in Citizai's places", async () => {
    const fetchMock = vi.fn();
    expect(await geocodePlace("Puerto Rico", fetchMock as any)).toBeNull();
    expect(await geocodePlace("Austin, Texas", fetchMock as any)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("uses the NWS hourly period that covers now", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("geocoding")) return json({ results: [{ name: "Boquerón", latitude: 18.02691, longitude: -67.16907, admin1: "Cabo Rojo" }] });
      if (url.includes("/points/")) return json({ properties: { forecastHourly: "https://api.weather.gov/gridpoints/SJU/73,93/forecast/hourly" } });
      return json({ properties: { periods: [
        { startTime: "2026-12-02T18:00:00-04:00", endTime: "2026-12-02T19:00:00-04:00", temperature: 80, temperatureUnit: "F", shortForecast: "Mostly Cloudy", isDaytime: false, probabilityOfPrecipitation: { value: 10 } },
        { startTime: "2026-12-02T19:00:00-04:00", endTime: "2026-12-02T20:00:00-04:00", temperature: 79, temperatureUnit: "F", shortForecast: "Isolated Rain Showers", isDaytime: false, probabilityOfPrecipitation: { value: 20 } },
      ] } });
    });
    const now = Date.parse("2026-12-02T19:30:00-04:00");
    const weather = await weatherNow("Boqueron, Puerto Rico", fetchMock as any, now);
    expect(weather).toMatchObject({ temperature: 79, shortForecast: "Isolated Rain Showers", precipitationChance: 20 });
    expect(weather?.forecastUrl).toBe("https://forecast.weather.gov/MapClick.php?lat=18.0269&lon=-67.1691");
    await weatherNow("Boqueron, Puerto Rico", fetchMock as any, now + 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("gives nothing where NWS has no gridded forecast", async () => {
    const fetchMock = vi.fn(async (url: string) => url.includes("geocoding")
      ? json({ results: [{ name: "Pago Pago", latitude: -14.27806, longitude: -170.7025, admin1: "Eastern District" }] })
      : json({ properties: {} }));
    expect(await weatherNow("Pago Pago, American Samoa", fetchMock as any, 0)).toBeNull();
  });
});

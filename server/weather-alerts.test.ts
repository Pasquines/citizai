// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { activeAlerts, clearWeatherCache, isAlertArea, toWeatherAlert } from "./weather-alerts";

const feature = (event: string, severity: string) => ({
  properties: {
    id: `urn:${event}`, event, severity, urgency: "Expected", headline: `${event} issued by NWS Tiyan GU`,
    areaDesc: "Guam; Rota", effective: "2026-12-03T04:06:00+10:00", expires: "2026-12-03T19:00:00+10:00",
    ends: "2026-12-05T04:00:00+10:00", instruction: "Stay out\nof the water.", senderName: "NWS Tiyan GU",
  },
});

describe("weather alerts", () => {
  beforeEach(() => clearWeatherCache());

  it("accepts only Citizai's places", () => {
    expect(isAlertArea("gu")).toBe(true);
    expect(isAlertArea("md")).toBe(true);
    expect(isAlertArea("us")).toBe(false);
    expect(isAlertArea("xx")).toBe(false);
  });

  it("passes NWS wording through and uses when the event ends", () => {
    const alert = toWeatherAlert(feature("High Surf Advisory", "Minor"))!;
    expect(alert.instruction).toBe("Stay out of the water.");
    expect(alert.expires).toBe("2026-12-05T04:00:00+10:00");
    expect(alert.sender).toBe("NWS Tiyan GU");
  });

  it("asks NWS for the area, most severe first, and caches for five minutes", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ features: [feature("High Surf Advisory", "Minor"), feature("Typhoon Warning", "Extreme")] })));
    const first = await activeAlerts("gu", fetchMock as any, 0);
    expect(fetchMock).toHaveBeenCalledWith("https://api.weather.gov/alerts/active?area=GU&status=actual", expect.objectContaining({ headers: expect.objectContaining({ "User-Agent": expect.stringContaining("Citizai") }) }));
    expect(first.map(a => a.event)).toEqual(["Typhoon Warning", "High Surf Advisory"]);
    await activeAlerts("gu", fetchMock as any, 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await activeAlerts("gu", fetchMock as any, 6 * 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("leaves out NWS tests, exercises and system messages", () => {
    const withStatus = (status: string) => ({ properties: { ...feature("Test Message", "Unknown").properties, status } });
    expect(toWeatherAlert(withStatus("Test"))).toBeNull();
    expect(toWeatherAlert(withStatus("Exercise"))).toBeNull();
    expect(toWeatherAlert(withStatus("System"))).toBeNull();
    expect(toWeatherAlert(withStatus("Actual"))?.event).toBe("Test Message");
  });
});

describe("alert areas for the map", () => {
  beforeEach(() => clearWeatherCache());
  it("keeps polygons NWS gives and skips alerts without one", async () => {
    const polygon = { type: "Polygon", coordinates: [[[144.7, 13.4], [144.9, 13.4], [144.9, 13.6], [144.7, 13.4]]] };
    const body = { features: [{ ...feature("Flash Flood Warning", "Severe"), geometry: polygon }, { ...feature("High Surf Advisory", "Minor"), geometry: null }] };
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify(body)));
    const { activeAlertAreas, toAlertArea } = await import("./weather-alerts");
    const areas = await activeAlertAreas("gu", fetchImpl as any, 0);
    expect(areas).toEqual([{ id: "urn:Flash Flood Warning", event: "Flash Flood Warning", severity: "Severe", geometry: polygon }]);
    expect(toAlertArea({ ...feature("X", "Minor"), geometry: { type: "Point", coordinates: [1, 2] } })).toBeNull();
    // The same NWS response serves the alerts list.
    await activeAlerts("gu", fetchImpl as any, 1);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

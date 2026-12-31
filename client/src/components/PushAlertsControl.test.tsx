// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { PushAlertsControl } from "./PushAlertsControl"

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe("alerts on this device", () => {
  it("shows Coming soon and stays off where push isn't available", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })))
    render(<PushAlertsControl />)
    expect(screen.getByText("Alerts on this device")).toBeTruthy()
    await waitFor(() => expect(screen.getByText("Coming soon")).toBeTruthy())
    const toggle = screen.getByTestId("switch-push-notifications")
    expect(toggle.getAttribute("aria-checked")).toBe("false")
    expect(toggle.hasAttribute("disabled")).toBe(true)
    expect(screen.queryByTestId("push-topics")).toBeNull()
  })

  it("speaks Spanish", () => {
    render(<PushAlertsControl spanish />)
    expect(screen.getByText("Alertas en este dispositivo")).toBeTruthy()
  })

  it("asks for at least one topic before turning on, and starts with the reader's own place", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ publicKey: "pub" }), { status: 200 })))
    vi.stubGlobal("PushManager", function PushManager() {})
    vi.stubGlobal("Notification", { permission: "default", requestPermission: vi.fn() })
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { getRegistration: async () => undefined } })
    try {
      render(<PushAlertsControl location="Hagåtña, Guam" />)
      await waitFor(() => expect(screen.getByTestId("push-topics")).toBeTruthy())
      const toggle = screen.getByTestId("switch-push-notifications")
      expect(toggle.hasAttribute("disabled")).toBe(true)
      expect(screen.queryByTestId("push-places")).toBeNull()
      fireEvent.click(screen.getByTestId("checkbox-push-topic-meetings"))
      await waitFor(() => expect(toggle.hasAttribute("disabled")).toBe(false))
      expect(screen.getByTestId("checkbox-push-place-gu").getAttribute("aria-checked")).toBe("true")
      expect(screen.getByTestId("checkbox-push-place-pr").getAttribute("aria-checked")).toBe("false")
    } finally {
      Reflect.deleteProperty(navigator, "serviceWorker")
    }
  })
})

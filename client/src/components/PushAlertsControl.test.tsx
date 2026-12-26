// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import { PushAlertsControl } from "./PushAlertsControl"

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe("weather warnings on this device", () => {
  it("shows Coming soon and stays off where push isn't available", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })))
    render(<PushAlertsControl />)
    expect(screen.getByText("Weather warnings on this device")).toBeTruthy()
    await waitFor(() => expect(screen.getByText("Coming soon")).toBeTruthy())
    const toggle = screen.getByTestId("switch-push-notifications")
    expect(toggle.getAttribute("aria-checked")).toBe("false")
    expect(toggle.hasAttribute("disabled")).toBe(true)
  })
  it("speaks Spanish", () => {
    render(<PushAlertsControl spanish />)
    expect(screen.getByText("Avisos del tiempo en este dispositivo")).toBeTruthy()
  })
})

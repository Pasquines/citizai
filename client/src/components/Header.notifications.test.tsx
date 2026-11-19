// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import Header from "./Header"
import { InterfaceLanguageProvider } from "@/lib/interface-language"

afterEach(cleanup)

const notifications = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `notification-${index}`,
    message: `Notice ${index}`,
    timestamp: new Date("2025-01-01T12:00:00Z"),
    read: false,
  }))

describe.each([
  ["en", 0, "Notifications, no unread notifications"],
  ["en", 1, "Notifications, 1 unread notification"],
  ["en", 9, "Notifications, 9 unread"],
  ["en", 13, "Notifications, 13 unread"],
  ["en", 99, "Notifications, 99 unread"],
  ["en", 150, "Notifications, 150 unread"],
  ["es", 0, "Notificaciones, ninguna sin leer"],
  ["es", 1, "Notificaciones, 1 notificación sin leer"],
  ["es", 9, "Notificaciones, 9 sin leer"],
  ["es", 13, "Notificaciones, 13 sin leer"],
  ["es", 99, "Notificaciones, 99 sin leer"],
  ["es", 150, "Notificaciones, 150 sin leer"],
] as const)("notification button name (%s, %i)", (language, count, expectedName) => {
  it("includes the full unread count in the accessible name and keeps its badge decorative", () => {
    render(
      <InterfaceLanguageProvider language={language}>
        <Header user={{ name: "Test Reader", email: "unused@example.com" }} notifications={notifications(count)} />
      </InterfaceLanguageProvider>,
    )
    const button = screen.getByTestId("button-notifications")
    expect(button.getAttribute("aria-label")).toBe(expectedName)
    if (count > 0) {
      const badge = button.querySelector('[data-testid="badge-notification-count"]')
      expect(badge?.getAttribute("aria-hidden")).toBe("true")
      expect(badge?.textContent).toBe(count > 99 ? "99+" : String(count))
    } else {
      expect(button.querySelector('[data-testid="badge-notification-count"]')).toBeNull()
    }
  })
})

it("does not count notifications that have already been read", () => {
  render(
    <InterfaceLanguageProvider language="en">
      <Header
        user={{ name: "Test Reader", email: "unused@example.com" }}
        notifications={notifications(13).map(notification => ({ ...notification, read: true }))}
      />
    </InterfaceLanguageProvider>,
  )
  expect(screen.getByTestId("button-notifications").getAttribute("aria-label"))
    .toBe("Notifications, no unread notifications")
  expect(screen.queryByTestId("badge-notification-count")).toBeNull()
})

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import Header from "./Header"
import { InterfaceLanguageProvider } from "@/lib/interface-language"

afterEach(cleanup)

describe.each(["en", "es"])("Account profile layout (%s)", language => {
  it("keeps profile details in the account menu, including occupation", async () => {
    render(
      <InterfaceLanguageProvider language={language}>
        <Header user={{
          name: "Test Reader", email: "unused@example.com",
          location: { city: "Austin", state: "Texas" }, occupation: "Original occupation",
        }} />
      </InterfaceLanguageProvider>,
    )
    expect(screen.queryByText("Austin, Texas")).toBeNull()
    expect(screen.queryByText("Original occupation")).toBeNull()
    fireEvent.keyDown(screen.getByTestId("button-user-menu"), { key: "Enter" })
    const menu = await screen.findByTestId("menu-user-dropdown")
    expect(menu.querySelector('[data-testid="text-account-name"]')?.textContent).toBe("Test Reader")
    expect(screen.getByTestId("text-user-location").textContent).toBe("Austin, Texas")
    expect(screen.getByTestId("text-user-occupation").textContent).toBe("Original occupation")
    expect(screen.getByText(language === "es" ? "Ocupación:" : "Occupation:")).toBeTruthy()
  })

  it("preserves the add-location action", async () => {
    const onLocationClick = vi.fn()
    render(
      <InterfaceLanguageProvider language={language}>
        <Header user={{ name: "Test Reader", email: "unused@example.com" }} onLocationClick={onLocationClick} />
      </InterfaceLanguageProvider>,
    )
    fireEvent.keyDown(screen.getByTestId("button-user-menu"), { key: "Enter" })
    fireEvent.click(await screen.findByTestId("menu-item-add-location"))
    expect(onLocationClick).toHaveBeenCalledOnce()
  })
})

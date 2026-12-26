// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Router } from "wouter"
import { SiteHeader } from "./SiteHeader"
import { AUTH_LANGUAGE_STORAGE_KEY } from "@/components/auth/auth-language"

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  window.scrollY = 0
})

const renderHeader = () => render(<Router><SiteHeader transparent /></Router>)

describe("SiteHeader", () => {
  it("turns solid once the page scrolls", () => {
    const { container } = renderHeader()
    const header = container.querySelector("header")!
    expect(header.className).not.toContain("citizai-site-header--solid")
    act(() => { window.scrollY = 120; window.dispatchEvent(new Event("scroll")) })
    expect(header.className).toContain("citizai-site-header--solid")
    act(() => { window.scrollY = 0; window.dispatchEvent(new Event("scroll")) })
    expect(header.className).not.toContain("citizai-site-header--solid")
  })

  it("switches between English and Spanish and sets the page language", () => {
    window.localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, "en")
    renderHeader()
    expect(document.documentElement.lang).toBe("en")
    fireEvent.click(screen.getByRole("button", { name: /ver en español/i }))
    expect(window.localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("es")
    expect(screen.getByRole("button", { name: /view in English/i })).toBeTruthy()
    expect(document.documentElement.lang).toBe("es")
  })
})

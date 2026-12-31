// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { SiteSettingsMenu } from "./SiteSettingsMenu"
import { AUTH_LANGUAGE_STORAGE_KEY } from "@/components/auth/auth-language"

afterEach(() => { cleanup(); localStorage.clear() })

it("keeps language, appearance, text size and motion together in one menu", () => {
  render(<SiteSettingsMenu />)
  fireEvent.click(screen.getByTestId("button-site-settings"))
  expect(screen.getByRole("button", { name: "English" })).toBeTruthy()
  expect(screen.getByRole("button", { name: "Gagana Sāmoa" })).toBeTruthy()
  expect(screen.getByRole("button", { name: "Fino' CHamoru" })).toBeTruthy()
  expect(screen.getByRole("button", { name: "Español" })).toBeTruthy()
  expect(screen.getByTestId("site-settings-theme-dark")).toBeTruthy()
  expect(screen.getByTestId("toggle-reduce-motion")).toBeTruthy()
  expect(screen.getByTestId("text-size-large")).toBeTruthy()
  fireEvent.click(screen.getByRole("button", { name: "Español" }))
  expect(localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("es")
  expect(screen.getByText("Ajustes del sitio")).toBeTruthy()
  expect(screen.getByText("Tamaño del texto")).toBeTruthy()
})

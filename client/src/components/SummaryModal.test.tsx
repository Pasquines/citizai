// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import SummaryModal from "./SummaryModal"
import Header from "./Header"
import { InterfaceLanguageProvider } from "@/lib/interface-language"

afterEach(cleanup)

describe("selected home language follows the impact action", () => {
  it("keeps popup controls Spanish and decodes the original title", () => {
    render(
      <InterfaceLanguageProvider language="es">
        <SummaryModal isOpen onClose={vi.fn()} article={{
          id: "example",
          title: "Baseball &amp; &#8217; &quot;Classic&quot;",
          url: "https://example.com/original",
        }} summary="Análisis de ejemplo" />
      </InterfaceLanguageProvider>,
    )
    expect(screen.getByRole("heading", { name: "Cómo te afecta" })).toBeTruthy()
    expect(screen.getByTestId("text-article-title").textContent).toBe('Baseball & ’ "Classic"')
    expect(screen.getByRole("button", { name: "Copiar" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeTruthy()
    expect(screen.getByRole("link", { name: "Leer el artículo completo" }).getAttribute("href"))
      .toBe("https://example.com/original")
  })

  it("uses the Spanish country abbreviation in the existing header", () => {
    render(<InterfaceLanguageProvider language="es"><Header legislativeStatus={[{
      id: "us_senate", name: "U.S. Senate", status: "In Session", lastUpdated: "2026-10-11",
    }]} /></InterfaceLanguageProvider>)
    expect(screen.getByTestId("link-legislative-us_senate").textContent).toContain("EE. UU. Senado")
  })
})

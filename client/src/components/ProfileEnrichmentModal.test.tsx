// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import ProfileEnrichmentModal from "./ProfileEnrichmentModal"
import { InterfaceLanguageProvider } from "@/lib/interface-language"

afterEach(cleanup)

const open = (language: string) => render(
  <InterfaceLanguageProvider language={language}>
    <ProfileEnrichmentModal isOpen onClose={vi.fn()} onSave={vi.fn(async () => {})} onDismiss={vi.fn()} />
  </InterfaceLanguageProvider>,
)

describe("civic profile privacy note", () => {
  it("sits next to the party and voter fields, in English", () => {
    open("en")
    fireEvent.click(screen.getByTestId("button-profile-next"))
    expect(screen.getByTestId("text-party-private").textContent).toBe("Never shared unless you choose")
    expect(screen.getByTestId("select-party").getAttribute("aria-describedby")).toBe("party-private")
    fireEvent.click(screen.getByTestId("button-profile-next"))
    expect(screen.getByTestId("text-voter-private").textContent).toBe("Never shared unless you choose")
  })

  it("and in Spanish", () => {
    open("es")
    fireEvent.click(screen.getByTestId("button-profile-next"))
    expect(screen.getByTestId("text-party-private").textContent).toBe("Nunca se comparte a menos que tú lo decidas")
  })
})

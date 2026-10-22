// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import CivicCalendar from "./CivicCalendar"

const state = vi.hoisted(() => ({ language: "es", empty: false }))
vi.mock("@clerk/react", () => ({ useUser: () => ({ user: { id: "unit-test-user" } }) }))
vi.mock("wouter", () => ({ useLocation: () => ["/calendar", vi.fn()] }))
vi.mock("@/lib/queryClient", () => ({ apiRequest: vi.fn() }))
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({
    isLoading: false,
    data: queryKey[0] === "/api/user/preferences" ? { language: state.language } : state.empty ? [] : [
      { id: "event", title: "Original event title", description: "Original description", location: "Original location", date: "2099-12-01", type: "Community Meeting", createdBy: "unit-test-user" },
    ],
  }),
}))
afterEach(cleanup)
describe.each(["en", "es"])("Civic calendar interface (%s)", language => {
  it("localizes controls and dialog while preserving event content", () => {
    state.language = language
    state.empty = false
    const es = language === "es"
    render(<CivicCalendar />)
    expect(screen.getByRole("heading", { name: es ? "Calendario cívico" : "Civic calendar" })).toBeTruthy()
    for (const text of ["Original event title", "Original description", "Original location"]) {
      expect(screen.getByText(text)).toBeTruthy()
    }
    expect(screen.getByText(es ? "Reunión comunitaria" : "Community Meeting")).toBeTruthy()
    expect(screen.getByTitle(es ? "Eliminar evento" : "Delete event")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: es ? "AÑADIR EVENTO" : "ADD EVENT" }))
    expect(screen.getByRole("heading", { name: es ? "Añadir evento cívico" : "Add civic event" })).toBeTruthy()
    expect(screen.getByLabelText(es ? "Título" : "Title")).toBeTruthy()
    expect(screen.getByPlaceholderText(es ? "Breve descripción del evento" : "Brief description of the event")).toBeTruthy()
    expect(screen.getByRole("button", { name: es ? "Cerrar" : "Close" })).toBeTruthy()
  })
  it("localizes the empty state", () => {
    state.language = language
    state.empty = true
    render(<CivicCalendar />)
    expect(screen.getByText(language === "es" ? "No hay próximos eventos. Añade uno para estar al tanto de las fechas cívicas." : "No upcoming events. Add one to stay on top of civic dates.")).toBeTruthy()
  })
})

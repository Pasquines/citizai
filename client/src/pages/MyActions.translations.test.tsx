// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { TooltipProvider } from "@/components/ui/tooltip"
import MyActions from "./MyActions"

const state = vi.hoisted(() => ({ language: "es" }))
vi.mock("@clerk/react", () => ({ useUser: () => ({ user: { id: "unit-test-user" } }) }))
vi.mock("wouter", () => ({ useLocation: () => ["/actions", vi.fn()] }))
vi.mock("@/lib/queryClient", () => ({
  apiRequest: vi.fn(),
  queryClient: { invalidateQueries: vi.fn() },
}))
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock("@tanstack/react-query", () => ({
  useMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({
    isLoading: false,
    data: queryKey[0] === "/api/user/preferences" ? { language: state.language } : [],
  }),
}))
afterEach(cleanup)
beforeEach(() => {
  localStorage.clear()
  localStorage.setItem("citizai-civic-notes", JSON.stringify([
    { id: "note", title: "My original title", body: "My original note", createdAt: "2026-10-01" },
  ]))
})

describe.each(["en", "es"])("My actions interface (%s)", language => {
  it("uses the saved language for the page and embedded controls without translating user text", () => {
    state.language = language
    const es = language === "es"
    render(<TooltipProvider><MyActions /></TooltipProvider>)
    for (const text of es
      ? ["Mis acciones", "Progreso cívico", "Historial de actividad cívica", "Lista cívica anual", "Asistente de redacción cívica", "Marcadores cívicos", "Notas cívicas"]
      : ["My actions", "Civic progress", "Civic activity timeline", "Annual civic checklist", "Civic writing assistant", "Civic bookmarks", "Civic notes"]) {
      expect(screen.getByText(text)).toBeTruthy()
    }
    expect(screen.getByText("My original title")).toBeTruthy()
    expect(screen.getByText("My original note")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: es ? "Añadir meta" : "Add goal" }))
    expect(screen.getByPlaceholderText(es ? "Ej.: asistir a una reunión del concejo municipal este mes" : "e.g. Attend a city council meeting this month")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: es ? "Registrar petición" : "Log petition" }))
    expect(screen.getByPlaceholderText(es ? "Título de la petición" : "Petition title")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: es ? "Configurar" : "Set up" }))
    expect(screen.getByText(es ? "Fecha de elecciones primarias" : "Primary election date")).toBeTruthy()
  })
})

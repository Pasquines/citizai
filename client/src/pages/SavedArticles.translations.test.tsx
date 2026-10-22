// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import SavedArticles from "./SavedArticles";

const state = vi.hoisted(() => ({ language: "es", empty: false }));
vi.mock("@clerk/react", () => ({ useUser: () => ({ user: { id: "unit-test-user" } }) }));
vi.mock("wouter", () => ({ useLocation: () => ["/saved", vi.fn()] }));
vi.mock("@/lib/queryClient", () => ({ apiRequest: vi.fn() }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ setQueryData: vi.fn(), invalidateQueries: vi.fn() }),
  useMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useQuery: ({ queryKey }: { queryKey: string[] }) => ({
    isLoading: false,
    data: queryKey[0] === "/api/user/preferences" ? { language: state.language, readLaterArticles: ["a"] }
      : state.empty ? [] : [{
        id: "a", title: "Original article title", summary: "Original article summary",
        source: "Original source", url: "https://example.com/", publishedAt: "2026-10-01",
        personalTags: ["Original user tag"],
      }],
  }),
}));
afterEach(cleanup);
beforeEach(() => { localStorage.clear(); state.empty = false; });

describe.each(["en", "es"])("Saved articles interface (%s)", language => {
  const es = language === "es";
  it("uses the profile language without a home provider and preserves article and user content", () => {
    state.language = language;
    render(<SavedArticles />);
    expect(screen.getByRole("heading", { name: es ? "Artículos guardados" : "Saved articles" })).toBeTruthy();
    expect(screen.getByText("Original article title")).toBeTruthy();
    expect(screen.getByText("Original article summary")).toBeTruthy();
    expect(screen.getAllByText("Original user tag").length).toBeGreaterThan(0);
    expect(screen.getByText(es ? "Leer artículo" : "Read article")).toBeTruthy();
    fireEvent.click(screen.getByTestId("button-note-a"));
    expect(screen.getByPlaceholderText(es ? "Añade una nota personal sobre este artículo…" : "Add a personal note about this article…")).toBeTruthy();
    fireEvent.click(screen.getByTestId("button-tags-a"));
    expect(screen.getByRole("button", { name: es ? "Guardar etiquetas" : "Save tags" })).toBeTruthy();
    fireEvent.change(screen.getByTestId("input-saved-search"), { target: { value: "nothing-matches" } });
    expect(screen.getByText(es ? "Ningún artículo coincide con tu búsqueda o etiqueta." : "No articles match your search or tag.")).toBeTruthy();
  });
  it("translates the empty state and browse control", () => {
    state.language = language;
    state.empty = true;
    render(<SavedArticles />);
    expect(screen.getByText(es ? "Aún no hay artículos guardados" : "No saved articles yet")).toBeTruthy();
    expect(screen.getByRole("button", { name: es ? "Explorar artículos" : "Browse articles" })).toBeTruthy();
  });
});

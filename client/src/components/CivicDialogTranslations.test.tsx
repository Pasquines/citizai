// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { InterfaceLanguageProvider } from "@/lib/interface-language";
import { apiRequest } from "@/lib/queryClient";
import BillSearchModal from "./BillSearchModal";
import CivicChatModal from "./CivicChatModal";

vi.mock("@/lib/queryClient", () => ({ apiRequest: vi.fn() }));
const api = vi.mocked(apiRequest);
const response = (body: unknown) => ({ json: async () => body } as Response);
const originalScroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterAll(() => {
  vi.unstubAllGlobals();
  if (originalScroll) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", originalScroll);
  else delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
});
beforeEach(() => api.mockReset());
afterEach(cleanup);

describe.each(["en", "es"] as const)("civic dialog copy (%s)", (language) => {
  const es = language === "es";
  it("localizes bill labels, empty/error states, and result labels, not bill content or requests", async () => {
    const bill = {
      billNumber: "H.R. 123", title: "Original bill title", summary: "Original bill summary",
      status: "Introduced", sponsor: "Original sponsor", introduced: "2026-01-01",
      lastAction: "Original legislative action", url: "https://www.congress.gov/",
      relevance: "Original relevance",
    };
    api.mockResolvedValueOnce(response({ bills: [] }))
      .mockRejectedValueOnce(new Error("Test failure"))
      .mockResolvedValueOnce(response({ bills: [bill] }));
    render(<InterfaceLanguageProvider language={language}>
      <BillSearchModal isOpen onClose={vi.fn()} />
    </InterfaceLanguageProvider>);
    expect(screen.getByText(es ? "Buscar legislación" : "Search legislation")).toBeTruthy();
    expect(screen.getByRole("button", { name: es ? "Cerrar" : "Close" })).toBeTruthy();
    expect(screen.getByText(es ? "reforma sanitaria" : "healthcare reform")).toBeTruthy();
    const input = screen.getByPlaceholderText(es ? "Buscar proyectos de ley, temas o palabras clave…" : "Search bills, topics, or keywords…");
    fireEvent.change(input, { target: { value: "housing" } });
    const search = screen.getByTestId("button-bill-search");
    expect(search.textContent).toContain(es ? "Buscar" : "Search");
    fireEvent.click(search);
    await screen.findByText(es ? /No se encontraron proyectos/ : /No bills found/);
    fireEvent.click(search);
    await screen.findByText(es ? "No se pudo completar la búsqueda. Inténtalo de nuevo." : "Could not complete search. Please try again.");
    expect(screen.getByTestId("button-bill-search-retry").textContent).toBe(es ? "Intentar de nuevo" : "Try again");
    fireEvent.click(screen.getByTestId("button-bill-search-retry"));
    await screen.findByText(bill.title);
    expect(screen.getByText(bill.summary)).toBeTruthy();
    expect(screen.getByText(bill.lastAction)).toBeTruthy();
    expect(screen.getByText(bill.status)).toBeTruthy();
    expect(screen.getByText(`${es ? "Proponente:" : "Sponsor:"} ${bill.sponsor}`)).toBeTruthy();
    expect(api).toHaveBeenLastCalledWith("POST", "/api/bills/search", { query: "housing", state: undefined });
  });

  it("localizes chat controls and errors without altering messages or answers", async () => {
    api.mockResolvedValueOnce(response({ response: "Original assistant answer" }))
      .mockRejectedValueOnce(new Error("Test failure"));
    render(<InterfaceLanguageProvider language={language}>
      <CivicChatModal isOpen onClose={vi.fn()} userLanguage={language} />
    </InterfaceLanguageProvider>);
    expect(screen.getByText(es ? "Asistente cívico" : "Civic assistant")).toBeTruthy();
    expect(screen.getByRole("button", { name: es ? "Cerrar" : "Close" })).toBeTruthy();
    expect(screen.getByText(es ? "¿Cómo me registro para votar?" : "How do I register to vote?")).toBeTruthy();
    const input = screen.getByPlaceholderText(es ? "Haz una pregunta cívica…" : "Ask a civic question…");
    const send = screen.getByRole("button", { name: es ? "Enviar mensaje" : "Send message" });
    fireEvent.change(input, { target: { value: "Original question" } });
    fireEvent.click(send);
    await screen.findByText("Original assistant answer");
    expect(screen.getByText("Original question")).toBeTruthy();
    expect(screen.getByTestId("button-chat-reset").textContent).toContain(es ? "Nueva conversación" : "New chat");
    expect(screen.getByText(es ? "Yo" : "Me")).toBeTruthy();
    fireEvent.change(input, { target: { value: "Second question" } });
    await waitFor(() => expect(send.hasAttribute("disabled")).toBe(false));
    fireEvent.click(send);
    await screen.findByText(es ? "No se pudo generar una respuesta fiable. Inténtalo de nuevo." : "Couldn't generate a reliable answer. Please try again.");
    expect(screen.getByTestId("button-chat-retry").textContent).toBe(es ? "Intentar de nuevo" : "Try again");
    expect(screen.getByText("Original assistant answer")).toBeTruthy();
    expect(api).toHaveBeenLastCalledWith("POST", "/api/civic-chat", expect.objectContaining({ message: "Second question", language }));
  });
});

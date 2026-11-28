// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import About from "./About";
import { AUTH_LANGUAGE_STORAGE_KEY } from "@/components/auth/auth-language";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const englishSections = [
  "The problem",
  "What Citizai does",
  "Where it starts",
  "What we stand by",
  "How we use AI",
  "What Citizai is not",
  "Who makes it",
];
const spanishSections = [
  "El problema",
  "Qué hace Citizai",
  "Dónde comienza",
  "Nuestros principios",
  "Cómo usamos la IA",
  "Lo que Citizai no es",
  "Quién lo hace",
];

describe("Citizai About page", () => {
  it("renders the complete English copy and semantic sections", () => {
    localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, "en");
    const { container } = render(<About />);
    expect(screen.getByRole("heading", { level: 1, name: "Civic life, in one calm place" })).toBeTruthy();
    expect(screen.getByText("About", { selector: ".about-eyebrow" })).toBeTruthy();
    for (const heading of englishSections) {
      expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
    }
    expect(screen.getByText("Citizai helps people keep up with everyday civic life: public meetings, legislation, road closures, and chances to comment. It works outside the noise of social media, so the information stays calm, clear, and reliable.")).toBeTruthy();
    expect(screen.getByText("Civic information is spread across many websites, each organized differently and hard to follow as things change. Local newsrooms don't have the staff to track all of it. Social media is a poor place to find it. So people miss meetings, deadlines, and decisions that affect them.")).toBeTruthy();
    expect(screen.getByText("Citizai begins in the US territories (Puerto Rico, Guam, the US Virgin Islands, American Samoa, and the Northern Mariana Islands) and Washington, DC, where civic information gaps are wide. It's built so any community can adapt it.")).toBeTruthy();
    expect(screen.getByText("AI helps Citizai read public documents, organize them, and sort what's relevant. It does not write the news or try to persuade anyone, and there is no engagement algorithm deciding what you see.")).toBeTruthy();
    expect(screen.getByText("It isn't a social network, an advocacy tool, or a replacement for journalism. Reporters still do the reporting; Citizai helps their work and public information reach people.")).toBeTruthy();
    expect(screen.getByText("Citizai is made by Pasquines, a nonprofit newsroom covering the US territories since 2013, with Opsin Design. The code is free under the MIT License.")).toBeTruthy();
    expect(container.querySelector(".about-contact")?.textContent).toBe("Questions or corrections: context@pasquines.us");
    const list = screen.getByRole("heading", { name: "What Citizai does" }).parentElement!;
    expect(within(list).getAllByRole("listitem").map(item => item.textContent)).toEqual([
      "Gathers civic information from public sources and newsrooms.",
      "Puts it in a consistent, easy-to-read format.",
      "Shows what matters to you, by place and topic.",
      "Works in English and Spanish.",
    ]);
    const cards = container.querySelectorAll(".about-principle");
    expect([...cards].map(card => [card.querySelector("h3")?.textContent, card.querySelector("p")?.textContent])).toEqual([
      ["Nonpartisan", "No side, no candidate, no agenda."],
      ["Sourced", "Every item links to where it came from."],
      ["Private", "No behavioral tracking."],
      ["Accessible", "Usable by everyone, including small newsrooms."],
      ["Open", "Free, open-source code anyone can reuse."],
      ["Useful, not addictive", "Built to inform, not to keep you scrolling."],
    ]);
  });

  it("renders Spanish content and refers to Puerto Rico as an archipelago", () => {
    localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, "es");
    render(<About />);
    expect(screen.getByRole("heading", { level: 1, name: "La vida cívica, en un solo lugar tranquilo" })).toBeTruthy();
    for (const heading of spanishSections) {
      expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
    }
    expect(screen.getByText(/Puerto Rico, un archipiélago/)).toBeTruthy();
    expect(screen.getByText("Reúne información cívica de fuentes públicas y medios de comunicación.")).toBeTruthy();
    expect(screen.getByText("La presenta en un formato coherente y fácil de leer.")).toBeTruthy();
    expect(screen.getByText("Muestra lo que te importa según el lugar y el tema.")).toBeTruthy();
    expect(screen.getByText("Funciona en inglés y español.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "No partidista" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Con fuentes" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Privacidad" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Accesible" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Abierto" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Útil, no adictivo" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "context@pasquines.us" }).getAttribute("href")).toBe("mailto:context@pasquines.us");
  });

  it("has public navigation and contact links without authentication or API dependencies", () => {
    const { container } = render(<About />);
    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelectorAll("a[href='/partners']").length).toBeGreaterThan(0);
    expect(container.querySelectorAll("a[href='/about']").length).toBeGreaterThan(0);
    expect(container.querySelectorAll("a[href='/']").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /context@pasquines\.us/ }).getAttribute("href")).toBe("mailto:context@pasquines.us");
  });

  it("switches language using and persisting the existing interface preference", () => {
    render(<About />);
    fireEvent.click(screen.getByRole("button", { name: "ES" }));
    expect(screen.getByRole("heading", { level: 1, name: "La vida cívica, en un solo lugar tranquilo" })).toBeTruthy();
    expect(localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("es");
    expect(document.documentElement.lang).toBe("es");
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByRole("heading", { level: 1, name: "Civic life, in one calm place" })).toBeTruthy();
    expect(localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("en");
  });
});

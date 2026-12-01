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
  it.each(["en", "es"] as const)("provides accessible localized visuals and optimized screenshots in %s", language => {
    localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, language);
    const { container } = render(<About />);
    expect(screen.getByRole("heading", { name: language === "es" ? "Cómo funciona Citizai" : "How Citizai works" })).toBeTruthy();
    const illustrations = container.querySelectorAll('main svg[role="img"]');
    expect(illustrations.length).toBe(5);
    for (const svg of illustrations) {
      for (const id of svg.getAttribute("aria-labelledby")!.split(" ")) {
        expect(svg.querySelector(`[id="${id}"]`)?.textContent?.length).toBeGreaterThan(15);
      }
    }
    const mobileFlow = container.querySelector(".about-flow-mobile")!;
    expect(mobileFlow.textContent).toContain(language === "es" ? "Alertas · planificadas" : "Alerts · planned");
    const communities = container.querySelector(".about-community-mobile")!;
    for (const place of ["Puerto Rico", "Guam", language === "es" ? "Islas Vírgenes" : "Virgin Islands", language === "es" ? "Samoa Americana" : "American Samoa", language === "es" ? "Marianas" : "Mariana", "Washington"]) {
      expect(communities.textContent).toContain(place);
    }
    const images = container.querySelectorAll<HTMLImageElement>(".about-device-frame img");
    expect(images.length).toBe(3);
    for (const image of images) {
      expect(image.getAttribute("src")).toMatch(new RegExp(`-${language}-1440\\.webp$`));
      expect(image.getAttribute("srcset")).toContain(`-${language}-720.webp 720w`);
      expect(image.getAttribute("loading")).toBe("lazy");
      expect(image.getAttribute("decoding")).toBe("async");
      expect(image.width).toBe(1440);
      expect(image.height).toBe(900);
      expect(image.alt.length).toBeGreaterThan(20);
    }
    expect(container.querySelector(".about-screen-card:last-child figcaption")?.textContent).toMatch(language === "es" ? /EJEMPLO/ : /DEMO/);
    expect(container.querySelectorAll(".about-principle-icon").length).toBe(6);
    expect(container.querySelectorAll(".about-comparison-column").length).toBe(4);
    expect(container.querySelector("#about-pasquines a")?.getAttribute("href")).toBe("https://pasquines.us");
    expect(container.querySelector("#about-opsin a")?.getAttribute("href")).toBe("https://opsin.design");
  });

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
    expect(screen.getByText("Citizai is a partnership between a newsroom and a design studio. The code is free under the MIT License.")).toBeTruthy();
    expect(screen.getByText(/^Territorial expertise\. A nonprofit newsroom that has covered all five US territories since 2013/)).toBeTruthy();
    expect(screen.getByText(/^Design\. Opsin designs accessible tools/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Donate to Pasquines/ }).getAttribute("href")).toBe("https://pasquines.us/donate-now/");
    expect(screen.getByRole("link", { name: /Donate to Opsin/ }).getAttribute("href")).toBe("https://opsin.design/donate/");
    expect(screen.getByRole("link", { name: "William-José Vélez González" }).getAttribute("href")).toBe("https://williamjo.se");
    expect(screen.getByText("September 18, 2025")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Research and documentation" })).toBeTruthy();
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
      ["Accessible", "Works with keyboards, screen readers and readable contrast."],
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
    fireEvent.click(screen.getByTestId("button-site-settings"));
    fireEvent.click(screen.getByRole("button", { name: "Español" }));
    expect(screen.getByRole("heading", { level: 1, name: "La vida cívica, en un solo lugar tranquilo" })).toBeTruthy();
    expect(localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("es");
    expect(document.documentElement.lang).toBe("es");
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("heading", { level: 1, name: "Civic life, in one calm place" })).toBeTruthy();
    expect(localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("en");
  });

  it("switches readings of the mark", () => {
    localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, "en");
    const { container } = render(<About />);
    const compass = screen.getByRole("button", { name: "Compass" });
    fireEvent.click(compass);
    expect(compass.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelector(".icon-schematic")?.getAttribute("data-reading")).toBe("compass");
    expect(screen.getByRole("heading", { name: "A compass for civic life" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Play rotation" })).toBeTruthy();
  });
});

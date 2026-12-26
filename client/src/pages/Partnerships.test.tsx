// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import Partnerships from "./Partnerships";
import { AUTH_LANGUAGE_STORAGE_KEY } from "@/components/auth/auth-language";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const pages = [
  ["overview", "Partner with Citizai", "Colabora con Citizai", "general"],
  ["newsrooms", "For local and community newsrooms", "Para medios locales y comunitarios", "newsroom"],
  ["governments", "For public offices and legislatures", "Para oficinas públicas y legislaturas", "government"],
  ["civic-organizations", "For civic and community organizations", "Para organizaciones cívicas y comunitarias", "civic organization"],
  ["developers", "For developers and open-source adopters", "Para desarrolladores y quienes adoptan código abierto", "developer"],
  ["funders", "For funders and supporters", "Para financiadores y colaboradores", "funder"],
] as const;

describe.each(pages)("partnership page %s", (type, english, spanish, subject) => {
  it.each([["en", english], ["es", spanish]] as const)("renders in %s with its own contact subject", (language, heading) => {
    localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, language);
    const { container } = render(<Partnerships type={type} />);
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeTruthy();
    expect(container.querySelector("main")?.getAttribute("id")).toBe("partnership-main");
    expect(screen.getByRole("link", { name: language === "es" ? "Saltar al contenido" : "Skip to content" })
      .getAttribute("href")).toBe("#partnership-main");
    const main = container.querySelector("main")!;
    const contact = within(main).getAllByRole("link").filter(link => link.getAttribute("href")?.startsWith("mailto:"));
    expect(contact.at(-1)?.getAttribute("href"))
      .toBe(`mailto:context@pasquines.us?subject=${encodeURIComponent(`Citizai partnership: ${subject}`)}`);
    // No contact forms: partners reach Pasquines by email. The only form is the newsroom civic feed checker, which takes a feed link.
    expect([...container.querySelectorAll("form")].filter(form => !form.closest("[data-testid=civic-feed-checker]"))).toHaveLength(0);
  });
});

it("offers five distinct partner paths, and links the public code", () => {
  render(<Partnerships type="overview" />);
  for (const [type] of pages.slice(1)) {
    expect(document.querySelector(`a[href="/partners/${type}"]`)).toBeTruthy();
  }
  cleanup();
  render(<Partnerships type="developers" />);
  expect(screen.getByText("Code on GitHub").closest("a")?.getAttribute("href")).toBe("https://github.com/Pasquines/citizai");
});

it("changes both the language and document language using the existing preference", () => {
  render(<Partnerships type="overview" />);
  fireEvent.click(screen.getByTestId("button-site-settings"));
  fireEvent.click(screen.getByRole("button", { name: "Español" }));
  expect(screen.getByRole("heading", { level: 1, name: "Colabora con Citizai" })).toBeTruthy();
  expect(localStorage.getItem(AUTH_LANGUAGE_STORAGE_KEY)).toBe("es");
  expect(document.documentElement.lang).toBe("es");
});

it.each(["en", "es"])("labels both open-network integrations as in progress, follow only, in %s", language => {
  localStorage.setItem(AUTH_LANGUAGE_STORAGE_KEY, language);
  render(<Partnerships type="developers" />);
  const section = screen.getByRole("heading", { level: 2, name: language === "es" ? "Redes abiertas" : "Open networks" }).closest("section")!;
  const items = within(section).getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(items[0].textContent).toContain("AT Protocol");
  expect(items[1].textContent).toContain("ActivityPub");
  for (const item of items) {
    expect(item.textContent).toContain(language === "es" ? "En progreso" : "In progress");
    expect(item.textContent).toContain(language === "es" ? "Compartir está planificado" : "Sharing is planned");
  }
  expect(section.textContent).toContain(language === "es" ? "no publica en estas redes" : "doesn't post to these networks");
});

it("lets newsrooms check a civic feed, with a link to the format", () => {
  render(<Partnerships type="newsrooms" />);
  const section = screen.getByRole("heading", { level: 2, name: "Share meetings and deadlines in a civic feed" }).closest("section")!;
  expect(within(section).getByText("Read the format").closest("a")?.getAttribute("href")).toBe("https://pasquines.github.io/citizai/newsrooms/civic-feed/");
  expect(within(section).getByLabelText("Check your civic feed")).toBeTruthy();
});

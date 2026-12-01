// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import ArticleCard from "./ArticleCard"
import { InterfaceLanguageProvider } from "@/lib/interface-language"

const article = {
  id: "quality",
  title: "World Baseball Classic &amp; its next season",
  summary: "<p>A fresh sports update &amp; more details.</p><p>The post Classic appeared first on Newsroom.</p>",
  source: "News &amp; Reports",
  url: "https://example.com/original",
  publishedAt: new Date("2026-10-10"),
  matchedInterests: ["Technology"],
  language: "es",
}

afterEach(cleanup)

describe("news card presentation", () => {
  it("links to the original story and strips bad labels, boilerplate, and entities", () => {
    render(<ArticleCard article={article} userLanguage="en" />)
    const title = screen.getByTestId("link-article-title-quality")
    expect(title.getAttribute("href")).toBe(article.url)
    expect(title.getAttribute("target")).toBe("_blank")
    expect(title.getAttribute("rel")).toContain("noopener")
    expect(title.textContent).toBe("World Baseball Classic & its next season")
    expect(screen.getByTestId("link-read-source-quality").getAttribute("aria-label")).toBe("Read on News & Reports")
    expect(screen.getAllByText("News & Reports")).toHaveLength(1)
    expect(screen.getByTestId("link-read-source-quality").getAttribute("href")).toBe(article.url)
    expect(screen.getByText("A fresh sports update & more details.")).toBeTruthy()
    expect(screen.getByText("Sports & recreation")).toBeTruthy()
    expect(screen.queryByText("Technology")).toBeNull()
    expect(screen.queryByText(/min read|READ ARTICLE|appeared first on/)).toBeNull()
    expect(screen.getByTestId("text-source-quality").textContent).toBe("News & Reports")
    expect(screen.getByTestId("text-time-quality")).toBeTruthy()
  })

  it("preserves save, follow and impact callbacks without opening the article", () => {
    const save = vi.fn(), follow = vi.fn(), impact = vi.fn()
    const open = vi.spyOn(window, "open")
    render(<ArticleCard article={article} onReadLater={save} onFollow={follow} onSummarize={impact} />)
    fireEvent.click(screen.getByTestId("button-read-later-quality"))
    fireEvent.click(screen.getByTestId("button-follow-quality"))
    fireEvent.click(screen.getByTestId("button-impact-quality"))
    expect(screen.getByTestId("button-impact-quality").className).toContain("whitespace-normal")
    expect(save).toHaveBeenCalledWith("quality")
    expect(follow).toHaveBeenCalledWith("quality")
    expect(impact).toHaveBeenCalledWith("quality")
    expect(screen.getByTestId("button-share-quality")).toBeTruthy()
    expect(open).not.toHaveBeenCalled()
    open.mockRestore()
  })

  it("exposes the existing saved state to the shared bookmark motion rule", () => {
    const { rerender } = render(<ArticleCard article={article} isReadLater={false} />)
    const bookmarkButton = screen.getByTestId("button-read-later-quality")
    expect(bookmarkButton.getAttribute("aria-pressed")).toBe("false")
    expect(bookmarkButton.getAttribute("data-state")).toBe("off")
    rerender(<ArticleCard article={article} isReadLater />)
    expect(bookmarkButton.getAttribute("aria-pressed")).toBe("true")
    expect(bookmarkButton.getAttribute("data-state")).toBe("on")
    expect(bookmarkButton.querySelector("svg")?.getAttribute("class")).toContain("fill-current")
  })

  it("uses the selected Spanish interface language for actions, topics and dates", () => {
    render(<InterfaceLanguageProvider language="es"><ArticleCard article={article} /></InterfaceLanguageProvider>)
    expect(screen.getByRole("button", { name: "Guardar para después" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "¿Cómo me afecta?" })).toBeTruthy()
    expect(screen.getByText("Deportes y recreación")).toBeTruthy()
    expect(screen.getByTestId("link-read-source-quality").getAttribute("aria-label")).toBe("Leer en News & Reports")
    expect(screen.getByTestId("text-time-quality").textContent).toMatch(/hace|en /)
  })
})

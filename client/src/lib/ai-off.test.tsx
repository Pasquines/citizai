// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import ArticleCard from "@/components/ArticleCard"
import { AiOffNote, AiOffTestProvider } from "@/lib/ai-off"

const article = { id: "a1", title: "Road repair", summary: "Crews start Monday.", source: "News", url: "https://example.com/a1", publishedAt: new Date("2026-12-20"), language: "en" }

afterEach(cleanup)

describe("No AI in the interface", () => {
  it("hides the impact button on stories when AI is off", () => {
    render(<AiOffTestProvider off={false}><ArticleCard article={article} userLanguage="en" /></AiOffTestProvider>)
    expect(screen.queryByTestId("button-impact-a1")).not.toBeNull()
    cleanup()
    render(<AiOffTestProvider off><ArticleCard article={article} userLanguage="en" /></AiOffTestProvider>)
    expect(screen.queryByTestId("button-impact-a1")).toBeNull()
    expect(screen.getByTestId("link-article-title-a1")).toBeTruthy()
  })
  it("says where to turn AI back on, in English or Spanish", () => {
    render(<AiOffNote />)
    expect(screen.getByTestId("text-ai-off").textContent).toContain("Settings → AI buttons")
    cleanup()
    render(<AiOffNote spanish />)
    expect(screen.getByTestId("text-ai-off").textContent).toContain("Configuración → Botones de IA")
  })
})

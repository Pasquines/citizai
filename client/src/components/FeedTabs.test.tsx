// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import FeedTabs from "./FeedTabs"

vi.mock("./ArticleCard", () => ({
  default: ({ article }: { article: { title: string } }) => <div>{article.title}</div>,
}))

const article = (id: string) => ({
  id,
  title: `${id} article`,
  summary: "A civic update",
  source: "Local newsroom",
  publishedAt: new Date(),
  url: `https://example.com/${id}`,
})

afterEach(cleanup)

describe("FeedTabs default content", () => {
  it("opens Discover when personalized articles are empty after loading", () => {
    const { rerender } = render(
      <FeedTabs personalizedFeed={[]} discoverFeed={[]} isLoading />,
    )
    rerender(
      <FeedTabs personalizedFeed={[]} discoverFeed={[article("discover")]} isLoading={false} />,
    )

    expect(screen.getByRole("tab", { name: "Discover" }).getAttribute("data-state")).toBe("active")
    expect(screen.getByText("discover article")).toBeTruthy()
    expect(screen.queryByText("No personalized articles yet. Complete your onboarding to see relevant civic content.")).toBeNull()
  })

  it("keeps For You as the default when personalized articles exist", () => {
    render(
      <FeedTabs personalizedFeed={[article("personalized")]} discoverFeed={[article("discover")]} />,
    )

    expect(screen.getByRole("tab", { name: "For You" }).getAttribute("data-state")).toBe("active")
    expect(screen.getByText("personalized article")).toBeTruthy()
  })

  it("shows available Discover articles even when the empty For You tab is selected", () => {
    render(
      <FeedTabs personalizedFeed={[]} discoverFeed={[article("discover")]} />,
    )
    fireEvent.mouseDown(screen.getByRole("tab", { name: "For You" }), { button: 0, ctrlKey: false })

    expect(screen.getByRole("tab", { name: "Discover" }).getAttribute("data-state")).toBe("active")
    expect(screen.getByText("discover article")).toBeTruthy()
  })

  it("shows newest stories first in both tabs, regardless of API order", () => {
    const old = { ...article("old"), publishedAt: new Date("2026-03-01") }
    const recent = { ...article("recent"), publishedAt: new Date("2026-10-10") }
    render(<FeedTabs personalizedFeed={[old, recent]} discoverFeed={[old, recent]} />)
    expect(screen.getByTestId("content-for-you").textContent).toBe("recent articleold article")
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Discover" }), { button: 0, ctrlKey: false })
    expect(screen.getByTestId("content-discover").textContent).toBe("recent articleold article")
  })

  it("keeps the server's tailored order and lets the reader switch to latest", () => {
    const local = { ...article("local"), publishedAt: new Date("2026-10-10T08:00Z") }
    const fresh = { ...article("fresh"), publishedAt: new Date("2026-10-10T12:00Z") }
    const onChange = vi.fn()
    render(<FeedTabs personalizedFeed={[local, fresh]} discoverFeed={[]} feedOrder="tailored" onFeedOrderChange={onChange} />)
    expect(screen.getByTestId("content-for-you").textContent).toBe("local articlefresh article")
    expect(screen.getByTestId("button-feed-order-tailored").getAttribute("aria-pressed")).toBe("true")
    fireEvent.click(screen.getByTestId("button-feed-order-latest"))
    expect(onChange).toHaveBeenCalledWith("latest")
  })

  it("keeps every story in the active feed mounted for normal document scrolling", () => {
    const articles = Array.from({ length: 40 }, (_, index) => article(`story-${index + 1}`))
    render(<FeedTabs personalizedFeed={articles} discoverFeed={[]} />)

    expect(screen.getByTestId("content-for-you").querySelectorAll(":scope > div")).toHaveLength(40)
    expect(screen.getByText("story-1 article")).toBeTruthy()
    expect(screen.getByText("story-40 article")).toBeTruthy()
  })
})
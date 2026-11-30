// @vitest-environment jsdom
import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import { ChatMarkdown } from "./ChatMarkdown"

describe("ChatMarkdown", () => {
  it("formats bold, lists and safe links without injecting HTML", () => {
    const { container } = render(<ChatMarkdown text={"**Register** by the deadline.\n\n- Visit [Vote.gov](https://vote.gov)\n- See https://example.gov/info.\n- [bad](javascript:alert(1)) <b>x</b>"} />)
    expect(container.querySelector("strong")?.textContent).toBe("Register")
    const links = [...container.querySelectorAll("a")].map(a => [a.textContent, a.getAttribute("href")])
    expect(links).toEqual([["Vote.gov", "https://vote.gov"], ["https://example.gov/info", "https://example.gov/info"]])
    expect(container.querySelectorAll("li")).toHaveLength(3)
    expect(container.querySelector("b")).toBeNull()
    expect(container.textContent).not.toContain("**")
  })
})

// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import CommentOpportunityCard, { daysLeft } from "./CommentOpportunityCard"
import { interleave } from "./FeedTabs"

afterEach(cleanup)

const item = {
  id: "fr-1", title: "Air plan approval; Puerto Rico", kind: "Proposed Rule", summary: "EPA proposes to approve.",
  issuer: "Environmental Protection Agency", commentsCloseOn: "2099-01-15",
  url: "https://www.federalregister.gov/d/1", commentUrl: "https://www.regulations.gov/commenton/1",
}

describe("comment opportunities in the feed", () => {
  it("counts days by calendar date", () => {
    expect(daysLeft("2026-12-03", new Date(2026, 10, 30, 23, 59))).toBe(3)
    expect(daysLeft("2026-11-30", new Date(2026, 10, 30, 8))).toBe(0)
  })

  it("leads with the action and links to the comment page", () => {
    render(<CommentOpportunityCard item={item} />)
    expect(screen.getByRole("article", { name: item.title })).toBeTruthy()
    expect(screen.getByText("Open for public comment")).toBeTruthy()
    expect(screen.getByRole("link", { name: /Submit a comment/ }).getAttribute("href")).toBe(item.commentUrl)
    expect(screen.getByRole("link", { name: /Read the notice/ }).getAttribute("href")).toBe(item.url)
  })

  it("places one action after every three articles and keeps leftovers", () => {
    const a = (id: string) => ({ id, title: id, summary: "", source: "", publishedAt: new Date(), url: "https://x.org" })
    const kinds = interleave(["1", "2", "3", "4"].map(a), [item, { ...item, id: "fr-2" }]).map(e => e.kind)
    expect(kinds).toEqual(["article", "article", "article", "comment", "article", "comment"])
  })
})

describe("Ask your AI prompt", async () => {
  const { buildPrompt } = await import("./AskYourAIModal")
  it("adds place, date, territory note and answer guidance", () => {
    const prompt = buildPrompt("How do I vote?", "Hagåtña, Guam", false, new Date(2026, 10, 30))
    expect(prompt).toContain("I live in Hagåtña, Guam, a U.S. territory.")
    expect(prompt).toContain("Today is November 30, 2026.")
    expect(prompt).toContain("differ from the states")
    expect(prompt).toContain("nonpartisan")
  })
  it("leaves out place lines without a location", () => {
    expect(buildPrompt("¿Cómo voto?", undefined, true)).not.toContain("Vivo en")
  })
})

describe("own assistant prompts", async () => {
  const { civicPrompt, impactRequest, letterRequest } = await import("@/lib/assistant-prompts")
  const { ownAssistant, externalAssistants } = await import("@shared/ai-assistants")
  it("only treats known assistants as external", () => {
    expect(ownAssistant("claude")).toBe("claude")
    expect(ownAssistant("citizai")).toBeNull()
    expect(ownAssistant("https://evil.example")).toBeNull()
    expect(externalAssistants.chatgpt.url("a b")).toBe("https://chatgpt.com/?q=a%20b")
  })
  it("builds an impact prompt with the story, interests and guidance", () => {
    const prompt = civicPrompt(impactRequest({ title: "Water rates rise", summary: "AAA approves", url: "https://x.pr/a", source: "Metro" }), { place: "San Juan, Puerto Rico", interests: ["Housing"] })
    expect(prompt).toContain('Story: "Water rates rise" (Metro)')
    expect(prompt).toContain("Topics I care about: Housing.")
    expect(prompt).toContain("a U.S. territory")
  })
  it("uses drafting guidance for letters", () => {
    const prompt = civicPrompt(letterRequest({ official: "Senator X", issue: "Roads", tone: "formal" }), { mode: "write" })
    expect(prompt).toContain("How to write it:")
    expect(prompt).toContain("leave marked blanks")
    expect(prompt).not.toContain("How to answer:")
  })
})

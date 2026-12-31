// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import MeetingCard, { meetingCalendarEvent } from "./MeetingCard"
import CommentOpportunityCard from "../CommentOpportunityCard"
import { interleave, meetingsToShow } from "../FeedTabs"
import type { FeedMeetings } from "@shared/feed-cards"

afterEach(cleanup)

const data: FeedMeetings = {
  place: "dc", slug: "dc", timeZone: "America/New_York", name: { en: "Washington, DC", es: "Washington, DC" }, source: "open-dc",
  meetings: [
    { id: "opendc-a", title: "Monthly Working Session", publicBody: "DC State Board of Education", startsAt: "2027-01-06T17:00:00-05:00", endsAt: "2027-01-06T20:00:00-05:00",
      location: "Livestream", url: "https://www.open-dc.gov/event/a", page: "/dc/meetings/opendc-a" },
    { id: "opendc-b", title: "January Board Meeting", publicBody: null, startsAt: "2027-01-07T10:00:00-05:00", endsAt: null,
      location: "The Executive Building", url: "https://www.open-dc.gov/event/b", page: "/dc/meetings/opendc-b" },
  ],
}
const now = new Date("2026-12-30T17:00:00Z")

describe("meeting card", () => {
  it("shows the next meeting as posted, with its actions", () => {
    render(<MeetingCard data={data} onAskAI={() => {}} now={now} />)
    const card = screen.getByRole("article", { name: "Monthly Working Session" })
    expect(within(card).getByText(/Public meeting · In 7 days/)).toBeTruthy()
    expect(within(card).getByText("DC State Board of Education")).toBeTruthy()
    expect(within(card).getByText(/Wednesday, January 6, 5:00/)).toBeTruthy()
    expect(within(card).getByText("Livestream")).toBeTruthy()
    expect(within(card).getByRole("link", { name: /Meeting page/ }).getAttribute("href")).toBe("https://www.open-dc.gov/event/a")
    expect(within(card).getByRole("button", { name: /Calendar/ })).toBeTruthy()
    expect(within(card).getByRole("button", { name: /Remind me/ })).toBeTruthy()
    expect(within(card).getByRole("link", { name: /All meetings/ }).getAttribute("href")).toBe("/dc/meetings")
    expect(within(card).getByText(/open-dc\.gov/)).toBeTruthy()
  })

  it("hands the reader's AI the meeting's own text", () => {
    const onAskAI = vi.fn()
    render(<MeetingCard data={data} onAskAI={onAskAI} now={now} />)
    fireEvent.click(screen.getByRole("button", { name: /Ask my AI/ }))
    expect(onAskAI.mock.calls[0][0]).toContain('posted this public meeting: "Monthly Working Session"')
    expect(onAskAI.mock.calls[0][0]).toContain("Meeting page: https://www.open-dc.gov/event/a")
  })

  it("hides Ask my AI without a way to open it", () => {
    render(<MeetingCard data={data} now={now} />)
    expect(screen.queryByRole("button", { name: /Ask my AI/ })).toBeNull()
  })

  it("brings another upcoming meeting to the front", () => {
    render(<MeetingCard data={data} now={now} />)
    fireEvent.click(screen.getByRole("button", { name: /January Board Meeting/ }))
    expect(screen.getByRole("article", { name: "January Board Meeting" })).toBeTruthy()
    expect(screen.getByRole("button", { name: /Monthly Working Session/ })).toBeTruthy()
  })

  it("opens reminder choices", () => {
    render(<MeetingCard data={data} now={now} />)
    fireEvent.click(screen.getByRole("button", { name: /Remind me/ }))
    expect(screen.getByRole("dialog", { name: /Remind me/ })).toBeTruthy()
    expect(screen.getByRole("button", { name: /Add to calendar/ })).toBeTruthy()
  })

  it("puts the posted times and links in the calendar file", () => {
    expect(meetingCalendarEvent(data.meetings[0], "open-dc", "en")).toMatchObject({
      uid: "opendc-a", title: "Monthly Working Session", location: "Livestream", url: "https://www.open-dc.gov/event/a",
      start: { at: "2027-01-06T17:00:00-05:00", end: "2027-01-06T20:00:00-05:00" },
    })
  })
})

describe("meetings in the feed", () => {
  const a = (id: string) => ({ id, title: id, summary: "", source: "", publishedAt: new Date(), url: "https://x.org" })
  it("come first among actions, after three stories", () => {
    const items = interleave(["1", "2", "3", "4", "5", "6"].map(a), [], 3, [{ kind: "meetings", data }])
    expect(items.map(e => e.kind)).toEqual(["article", "article", "article", "meetings", "article", "article", "article"])
  })
  it("follow the search and the Meetings filter", () => {
    expect(meetingsToShow(data, "", [])?.meetings).toHaveLength(2)
    expect(meetingsToShow(data, "executive", [])?.meetings.map(m => m.id)).toEqual(["opendc-b"])
    expect(meetingsToShow(data, "nothing like this", [])).toBeNull()
    expect(meetingsToShow(data, "", ["news"])).toBeNull()
    expect(meetingsToShow(data, "", ["news", "public-meetings"])).not.toBeNull()
    expect(meetingsToShow(null, "", [])).toBeNull()
  })
})

describe("comment period card", () => {
  const forum = {
    id: "vatownhall-1", title: "Cosmetology Compact Amendment", kind: "Regulatory action", summary: "18 VAC 41 - 20 Barbering and Cosmetology Regulations",
    issuer: "Board for Barbers and Cosmetology", commentsCloseOn: "2099-01-27", url: "https://townhall.virginia.gov/L/comments.cfm?stageid=1",
    commentUrl: "https://townhall.virginia.gov/L/comments.cfm?stageid=1", source: "Virginia Regulatory Town Hall", stage: "Final",
    page: "/virginia/comment-periods/vatownhall-1", timeZone: "America/New_York",
  }
  it("names the state source, shows time left and links to where to comment", () => {
    render(<CommentOpportunityCard item={forum} />)
    const card = screen.getByRole("article", { name: forum.title })
    expect(within(card).getByText(/Virginia Regulatory Town Hall · Regulatory action · Final stage · Board for Barbers and Cosmetology/)).toBeTruthy()
    expect(within(card).getByText(/days left/)).toBeTruthy()
    expect(within(card).getByRole("link", { name: /Comment on the official site/ }).getAttribute("href")).toBe(forum.commentUrl)
    expect(within(card).getByRole("button", { name: /Share/ })).toBeTruthy()
  })
  it("offers deadline reminders", () => {
    render(<CommentOpportunityCard item={forum} />)
    fireEvent.click(screen.getByRole("button", { name: /Remind me/ }))
    const dialog = screen.getByRole("dialog", { name: /Remind me/ })
    expect(within(dialog).getByText("A week before it closes")).toBeTruthy()
    expect(within(dialog).getByText("The day before")).toBeTruthy()
    expect(within(dialog).getByText("On the last day")).toBeTruthy()
  })
})

describe("Ask my AI from a card", async () => {
  const { default: AskYourAIModal } = await import("../AskYourAIModal")
  it("starts with the item's text and adds nothing about the reader unless they choose", () => {
    render(<AskYourAIModal isOpen onClose={() => {}} userLocation={{ city: "Washington", state: "DC" }} interests={["Housing"]} about="I rent." initialQuestion={"Public meeting: \"Monthly Working Session\""} />)
    const box = screen.getByLabelText("What your AI gets") as HTMLTextAreaElement
    expect(box.value).toBe("Public meeting: \"Monthly Working Session\"")
    const link = () => screen.getAllByRole("link", { name: /Ask/ })[0].getAttribute("href") ?? ""
    expect(decodeURIComponent(link())).not.toMatch(/Washington|Housing|I rent/)
    fireEvent.click(screen.getByLabelText(/Add my town from my profile \(Washington, DC\)/))
    expect(decodeURIComponent(link())).toContain("I live in Washington, DC.")
    expect(decodeURIComponent(link())).not.toMatch(/Housing|I rent/)
  })
})

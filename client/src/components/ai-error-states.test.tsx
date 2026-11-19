// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import DigestCard from "./DigestCard"
import DistrictInfoWidget from "./DistrictInfoWidget"
import ReportIssueModal from "./ReportIssueModal"
import FactCheckModal from "./FactCheckModal"
import BillSearchModal from "./BillSearchModal"
import CivicChatModal from "./CivicChatModal"
import DailyCivicBriefing from "./DailyCivicBriefing"

const apiRequest = vi.hoisted(() => vi.fn())
vi.mock("@/lib/queryClient", () => ({ apiRequest }))

const renderWithQuery = (component: React.ReactNode) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}>{component}</QueryClientProvider>)
}

const response = (body: object) => ({ json: async () => body })

beforeEach(() => apiRequest.mockReset())
afterEach(cleanup)

// Radix Select scrolls the active option; jsdom does not implement scrolling.
HTMLElement.prototype.scrollIntoView = vi.fn()

describe("generated content failures", () => {
  it("clears the previous digest on refresh and shows a retry action after failure", async () => {
    apiRequest.mockResolvedValueOnce(response({ content: "Last week's digest", generatedAt: "2026-09-20T12:00:00Z" }))
      .mockRejectedValueOnce(new Error("502: AI_EMPTY_RESPONSE"))
      .mockResolvedValueOnce(response({ content: "Fresh digest", generatedAt: "2026-09-23T12:00:00Z" }))

    renderWithQuery(<DigestCard userId="user" location="Austin, Texas" />)
    fireEvent.click(screen.getByRole("button", { name: /generate digest/i }))
    expect(await screen.findByText("Last week's digest")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /refresh/i }))
    await waitFor(() => expect(screen.getByText(/Could not generate digest\. Please try again\./i)).toBeTruthy())
    expect(screen.queryByText("Last week's digest")).toBeNull()
    expect(screen.queryByTestId("digest-content")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /try again/i }))
    expect(await screen.findByText("Fresh digest")).toBeTruthy()
    expect(apiRequest).toHaveBeenCalledTimes(3)
  })

  it("removes old district details on refresh failure and offers retry", async () => {
    apiRequest.mockResolvedValueOnce(response({
      congressionalDistrict: "Old district", stateLegislativeDistrict: "",
      stateSenatorialDistrict: "", countyOrBorough: "", municipality: "",
      voterRegistrationUrl: "", pollingLocatorUrl: "", notes: "",
    })).mockRejectedValueOnce(new Error("502: AI_INVALID_RESPONSE"))
      .mockResolvedValueOnce(response({
        congressionalDistrict: "New district", stateLegislativeDistrict: "",
        stateSenatorialDistrict: "", countyOrBorough: "", municipality: "",
        voterRegistrationUrl: "", pollingLocatorUrl: "", notes: "",
      }))

    renderWithQuery(<DistrictInfoWidget location="Austin, Texas" />)
    fireEvent.click(screen.getByRole("button", { name: /look up my districts/i }))
    expect(await screen.findByText("Old district")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: /refresh/i }))
    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't generate a reliable answer. Please try again.")
    expect(screen.queryByText("Old district")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /try again/i }))
    expect(await screen.findByText("New district")).toBeTruthy()
    expect(apiRequest).toHaveBeenCalledTimes(3)
  })

  it("hides old report guidance when the next analysis fails", async () => {
    apiRequest.mockResolvedValueOnce(response({
      guidance: {
        priority: "High",
        onlineReporting: { available: false },
        contacts: [{ name: "Old contact", phone: "555-0100", website: "https://example.org", description: "City office" }],
        expectedTimeframe: "Three days",
        tips: ["Take a photo"],
      },
    })).mockRejectedValueOnce(new Error("502: AI_INVALID_RESPONSE"))

    renderWithQuery(<ReportIssueModal isOpen onClose={() => {}} userLocation={{ city: "Austin", state: "Texas" }} />)
    const trigger = screen.getByTestId("select-issue-type")
    fireEvent.keyDown(trigger, { key: "ArrowDown" })
    fireEvent.click(await screen.findByRole("option", { name: "Public Safety" }))
    fireEvent.change(screen.getByTestId("textarea-description"), { target: { value: "Broken streetlight" } })
    fireEvent.click(screen.getByTestId("button-analyze"))
    expect(await screen.findByText("Old contact")).toBeTruthy()

    fireEvent.click(screen.getByTestId("button-analyze"))
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't generate a reliable answer. Please try again.")
    expect(screen.queryByText("Old contact")).toBeNull()
    expect(screen.queryByText("How to report this issue")).toBeNull()
  })

  it("shows retry guidance instead of rendering an incomplete successful report response", async () => {
    apiRequest.mockResolvedValueOnce(response({ guidance: { priority: "High", contacts: [], tips: [] } }))
      .mockResolvedValueOnce(response({ guidance: {
        priority: "Medium",
        contacts: [{ name: "City office", phone: "555-0100", website: "https://example.org", description: "Reports" }],
        onlineReporting: { available: false },
        expectedTimeframe: "Three days",
        tips: ["Take a photo"],
      } }))

    renderWithQuery(<ReportIssueModal isOpen onClose={() => {}} userLocation={{ city: "Austin", state: "Texas" }} />)
    fireEvent.keyDown(screen.getByTestId("select-issue-type"), { key: "ArrowDown" })
    fireEvent.click(await screen.findByRole("option", { name: "Public Safety" }))
    fireEvent.change(screen.getByTestId("textarea-description"), { target: { value: "Broken streetlight" } })
    fireEvent.click(screen.getByTestId("button-analyze"))

    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't generate a reliable answer. Please try again.")
    expect(screen.queryByText("How to report this issue")).toBeNull()
    fireEvent.click(screen.getByTestId("button-analyze"))
    expect(await screen.findByText("City office")).toBeTruthy()
    expect(screen.queryByRole("alert")).toBeNull()
    expect(apiRequest).toHaveBeenCalledTimes(2)
  })

  it("does not render an incomplete fact-check and retries the same claim", async () => {
    apiRequest.mockResolvedValueOnce(response({ verdict: "TRUE" }))
      .mockResolvedValueOnce(response({
        verdict: "TRUE",
        explanation: "The claim is supported by the cited record.",
        sources: ["https://example.org/source"],
      }))

    renderWithQuery(<FactCheckModal isOpen onClose={() => {}} />)
    fireEvent.change(screen.getByTestId("textarea-fact-claim"), { target: { value: "A civic claim" } })
    fireEvent.click(screen.getByTestId("button-fact-check"))
    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't generate a reliable answer. Please try again.")
    expect(screen.queryByText("The claim is supported by the cited record.")).toBeNull()

    fireEvent.click(screen.getByTestId("button-fact-check-retry"))
    expect(await screen.findByText("The claim is supported by the cited record.")).toBeTruthy()
    expect(apiRequest).toHaveBeenCalledTimes(2)
  })

  it("clears incomplete bill results and retries without crashing", async () => {
    apiRequest.mockResolvedValueOnce(response({ bills: [{ title: "Missing required fields" }] }))
      .mockResolvedValueOnce(response({
        availability: "available",
        bills: [{
          billNumber: "H.R. 1", title: "A complete bill", status: "Introduced",
          sponsor: "A sponsor", summary: "A summary", introduced: "2026-01-01",
          lastAction: "Referred", url: "https://congress.gov/bill/1", relevance: "Relevant",
          sourceUrl: "https://www.congress.gov/bill/119th-congress/house-bill/1",
          fetchedAt: "2026-01-02T12:00:00.000Z", sourceUpdatedAt: null,
        }],
      }))

    renderWithQuery(<BillSearchModal isOpen onClose={() => {}} />)
    fireEvent.change(screen.getByTestId("input-bill-search"), { target: { value: "housing" } })
    fireEvent.click(screen.getByTestId("button-bill-search"))
    expect((await screen.findByRole("alert")).textContent).toContain("Could not complete search. Please try again.")
    expect(screen.queryByText("Missing required fields")).toBeNull()

    fireEvent.click(screen.getByTestId("button-bill-search-retry"))
    expect(await screen.findByText("A complete bill")).toBeTruthy()
    expect(apiRequest).toHaveBeenCalledTimes(2)
  })

  it("keeps malformed civic chat responses out of the conversation and retries", async () => {
    apiRequest.mockResolvedValueOnce(response({ response: "" }))
      .mockResolvedValueOnce(response({ response: "Here is a reliable answer." }))

    renderWithQuery(<CivicChatModal isOpen onClose={() => {}} />)
    fireEvent.click(screen.getByRole("button", { name: "How do I register to vote?" }))
    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't generate a reliable answer. Please try again.")
    expect(screen.queryByText("undefined")).toBeNull()

    fireEvent.click(screen.getByTestId("button-chat-retry"))
    expect(await screen.findByText("Here is a reliable answer.")).toBeTruthy()
    expect(apiRequest).toHaveBeenCalledTimes(2)
  })

  it("does not render an incomplete daily briefing and retries generation", async () => {
    apiRequest.mockResolvedValueOnce(response({ headline: "Only a headline" }))
      .mockResolvedValueOnce(response({
        headline: "Today's civic briefing",
        points: ["Attend a public meeting"],
        civicTip: "Check your local agenda.",
      }))

    renderWithQuery(<DailyCivicBriefing location="Austin, Texas" interests={["local government"]} />)
    fireEvent.click(screen.getByRole("button", { name: /get today's briefing/i }))
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", "Couldn't generate a reliable answer. Please try again.")
    expect(screen.queryByText("Only a headline")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /get today's briefing/i }))
    expect(await screen.findByText("Today's civic briefing")).toBeTruthy()
    expect(apiRequest).toHaveBeenCalledTimes(2)
  })
})
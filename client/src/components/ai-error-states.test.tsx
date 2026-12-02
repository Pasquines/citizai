// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import DigestCard from "./DigestCard"
import DistrictInfoWidget from "./DistrictInfoWidget"
import ReportIssueModal from "./ReportIssueModal"
import BillSearchModal from "./BillSearchModal"
import DailyCivicBriefing from "./DailyCivicBriefing"

const apiRequest = vi.hoisted(() => vi.fn())
vi.mock("@/lib/queryClient", () => ({ apiRequest, queryClient: { invalidateQueries: vi.fn() } }))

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

  it("logs a community issue without asking AI for contacts", async () => {
    apiRequest.mockResolvedValueOnce({ ok: true, json: async () => ({}) })
    renderWithQuery(<ReportIssueModal isOpen onClose={() => {}} userId="user" userLocation={{ city: "Austin", state: "Texas" }} />)
    fireEvent.keyDown(screen.getByTestId("select-issue-type"), { key: "ArrowDown" })
    fireEvent.click(await screen.findByRole("option", { name: "Public Safety" }))
    fireEvent.change(screen.getByTestId("textarea-description"), { target: { value: "Broken streetlight" } })
    fireEvent.click(screen.getByTestId("button-save-report"))
    expect(await screen.findByTestId("report-saved-indicator")).toBeTruthy()
    expect(apiRequest).toHaveBeenCalledTimes(1)
    expect(apiRequest.mock.calls[0][1]).toBe("/api/user/user/reports")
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
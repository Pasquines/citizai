// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import PersonalizedIssuesWidget from "./PersonalizedIssuesWidget"

const apiRequest = vi.hoisted(() => vi.fn())
vi.mock("@/lib/queryClient", () => ({ apiRequest }))

const renderWithQuery = (component: React.ReactNode) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}>{component}</QueryClientProvider>)
}

const response = (body: object) => ({ json: async () => body })

beforeEach(() => apiRequest.mockReset())
afterEach(cleanup)

describe("remaining AI-backed widgets", () => {
  it("does not render malformed personalized issues and offers a retry", async () => {
    apiRequest.mockResolvedValueOnce(response({ issues: [{ issue: "Only a title" }] }))
      .mockResolvedValueOnce(response({
        issues: [{
          issue: "Transit funding", relevance: "It affects local service.",
          action: "Review the transit board agenda.", urgency: "medium",
        }],
      }))

    renderWithQuery(
      <PersonalizedIssuesWidget location="Austin, Texas" interests={["transit"]} />,
    )
    fireEvent.click(screen.getByRole("button", { name: /analyze my profile/i }))
    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't generate reliable")
    expect(screen.queryByText("Only a title")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /try again/i }))
    expect(await screen.findByText("Transit funding")).toBeTruthy()
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(2))
  })
})
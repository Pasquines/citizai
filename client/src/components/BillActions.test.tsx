// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import BillActions from "./BillActions"
import { readWatchedBills, watchBill } from "@/lib/watched-bills"

const renderActions = (props: Parameters<typeof BillActions>[0]) =>
  render(<QueryClientProvider client={new QueryClient()}><BillActions {...props} /></QueryClientProvider>)

describe("BillActions", () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => cleanup())

  it("links to the legislature's own pages", () => {
    renderActions({ jurisdiction: "md", label: "HB 1: Test", url: "https://mgaleg.maryland.gov/x" })
    expect(screen.getByTestId("bill-action-lawmakers").getAttribute("href")).toBe("https://mgaleg.maryland.gov/mgawebsite/Members/District")
    expect(screen.getByTestId("bill-action-take-part").getAttribute("href")).toContain("WitnessSignup")
  })

  it("follows and unfollows a bill, keeping its official link", () => {
    renderActions({ jurisdiction: "pr", label: "PS 5: Test", url: "https://example.gov/ps5" })
    fireEvent.click(screen.getByTestId("bill-action-follow"))
    expect(readWatchedBills()).toHaveLength(1)
    expect(readWatchedBills()[0]).toMatchObject({ name: "PS 5: Test", url: "https://example.gov/ps5" })
    expect(screen.getByTestId("bill-action-follow").getAttribute("aria-pressed")).toBe("true")
    fireEvent.click(screen.getByTestId("bill-action-follow"))
    expect(readWatchedBills()).toHaveLength(0)
    expect(screen.getByTestId("bill-action-follow").getAttribute("aria-pressed")).toBe("false")
  })

  it("shows the reader's members of Congress for federal bills", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ officials: [{ name: "Jane Doe", office: "US Senator", phone: "202-224-0000", contactUrl: "https://www.senate.gov/x" }] }))))
    renderActions({ jurisdiction: "us", label: "H.R. 1: Test" })
    fireEvent.click(screen.getByTestId("bill-action-contact"))
    expect(await screen.findByText("Jane Doe")).toBeTruthy()
    expect(screen.getByText("202-224-0000").closest("a")?.getAttribute("href")).toBe("tel:2022240000")
    vi.unstubAllGlobals()
  })

  it("dedupes the watchlist by link", () => {
    watchBill("A", "https://x.gov/a")
    watchBill("A renamed", "https://x.gov/a")
    expect(readWatchedBills()).toHaveLength(1)
  })
})

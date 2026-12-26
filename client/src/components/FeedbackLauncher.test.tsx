// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Router } from "wouter"
import FeedbackLauncher from "./FeedbackLauncher"

beforeEach(() => { vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"] }) })
afterEach(() => { cleanup(); vi.useRealTimers(); window.scrollY = 0 })

const scrollTo = (y: number) => act(() => {
  window.scrollY = y
  window.dispatchEvent(new Event("scroll"))
  vi.advanceTimersByTime(20)
})

describe("FeedbackLauncher", () => {
  it("steps aside while the reader scrolls down and comes back on scroll up", () => {
    render(<QueryClientProvider client={new QueryClient()}><Router><FeedbackLauncher /></Router></QueryClientProvider>)
    const button = screen.getByTestId("feedback-launcher")
    act(() => { vi.advanceTimersByTime(1300) })
    expect(button.getAttribute("data-visible")).toBe("true")
    scrollTo(400)
    expect(button.getAttribute("data-visible")).toBe("false")
    scrollTo(404)
    expect(button.getAttribute("data-visible")).toBe("false")
    scrollTo(300)
    expect(button.getAttribute("data-visible")).toBe("true")
    scrollTo(700)
    expect(button.getAttribute("data-visible")).toBe("false")
    scrollTo(50)
    expect(button.getAttribute("data-visible")).toBe("true")
  })
})

// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { readFileSync } from "node:fs"
import { CountBadge } from "./count-badge"

afterEach(cleanup)

describe("CountBadge", () => {
  it.each([
    [0, null],
    [1, "1"],
    [9, "9"],
    [13, "13"],
    [99, "99"],
    [150, "99+"],
  ])("renders count %i as %s", (count, expected) => {
    const { container } = render(<CountBadge count={count} data-testid="count-badge" />)
    if (expected === null) {
      expect(container.firstChild).toBeNull()
      return
    }
    expect(screen.getByTestId("count-badge").textContent).toBe(expected)
    if (count > 99) {
      expect(screen.getByTestId("count-badge").getAttribute("aria-label")).toBe("150")
      expect(screen.getByRole("img", { name: "150" })).toBeTruthy()
    }
  })

  it("forwards span attributes and keeps decorative badges hidden from assistive technology", () => {
    render(<CountBadge count={13} aria-hidden="true" data-testid="decorative-count" />)
    const badge = screen.getByTestId("decorative-count")
    expect(badge.tagName).toBe("SPAN")
    expect(badge.getAttribute("aria-hidden")).toBe("true")
  })

  it("preserves explicit zero totals outside the notification bell", () => {
    render(<CountBadge count={0} showZero data-testid="zero-total" />)
    expect(screen.getByTestId("zero-total").textContent).toBe("0")
  })

  it("keys the animated label by the actual count, including capped values", () => {
    const { rerender } = render(<CountBadge count={150} data-testid="count-badge" />)
    const firstLabel = screen.getByTestId("count-badge").firstElementChild
    rerender(<CountBadge count={151} data-testid="count-badge" />)
    expect(screen.getByTestId("count-badge").textContent).toBe("99+")
    expect(screen.getByTestId("count-badge").firstElementChild).not.toBe(firstLabel)
  })

  it("uses a non-wrapping minimum-height pill, ring, and shared motion tokens", () => {
    const css = readFileSync("client/src/components/ui/count-badge.css", "utf8")
    expect(css).toMatch(/height:\s*18px/)
    expect(css).toMatch(/min-width:\s*18px/)
    expect(css).toMatch(/white-space:\s*nowrap/)
    expect(css).toMatch(/box-shadow:[^;]*2px[^;]*var\(--card\)/)
    expect(css).toContain("var(--motion-duration-fast")
    expect(css).toContain("var(--motion-ease")
    expect(css).toContain("@media (prefers-reduced-motion: reduce)")
  })

  it("keeps the small badge text above AA contrast in both actual app themes", () => {
    const theme = readFileSync("client/src/index.css", "utf8")
    const css = readFileSync("client/src/components/ui/count-badge.css", "utf8")
    const primaries = [...theme.matchAll(/--primary:\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/g)]
    const foregrounds = [
      css.match(/\.count-badge\s*\{[^}]*\bcolor:\s*(#[\da-f]+)/i)?.[1],
      css.match(/\.dark\s+\.count-badge\s*\{[^}]*\bcolor:\s*(#[\da-f]+)/i)?.[1],
    ]
    const luminance = (rgb: number[]) => rgb.reduce((sum, value, index) => {
      const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      return sum + linear * [0.2126, 0.7152, 0.0722][index]
    }, 0)
    expect(primaries).toHaveLength(2)
    primaries.forEach((primary, index) => {
      const [h, s, l] = [+primary[1] / 30, +primary[2] / 100, +primary[3] / 100]
      const a = s * Math.min(l, 1 - l)
      const background = [0, 8, 4].map(n => {
        const k = (n + h) % 12
        return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
      })
      expect(foregrounds[index]).toBeTruthy()
      let hex = foregrounds[index]!.slice(1)
      if (hex.length === 3) hex = [...hex].map(value => value + value).join("")
      const foreground = [0, 2, 4].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255)
      const luminances = [luminance(background), luminance(foreground)].sort((a, b) => a - b)
      expect((luminances[1] + 0.05) / (luminances[0] + 0.05)).toBeGreaterThanOrEqual(4.5)
    })
  })
})

// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { TextSizeControl } from "./TextSizeControl"
import { readTextSize, TEXT_SIZE_KEY } from "@/lib/text-size"

afterEach(() => { cleanup(); localStorage.clear(); delete document.documentElement.dataset.textSize })

describe("text size", () => {
  it("starts at the default and makes text bigger on this device", () => {
    render(<TextSizeControl />)
    expect(screen.getByText("Text size")).toBeTruthy()
    expect(screen.getByTestId("text-size-default").getAttribute("aria-pressed")).toBe("true")
    fireEvent.click(screen.getByTestId("text-size-larger"))
    expect(document.documentElement.dataset.textSize).toBe("larger")
    expect(localStorage.getItem(TEXT_SIZE_KEY)).toBe("larger")
    expect(screen.getByTestId("text-size-larger").getAttribute("aria-pressed")).toBe("true")
    fireEvent.click(screen.getByTestId("text-size-default"))
    expect(document.documentElement.dataset.textSize).toBeUndefined()
    expect(localStorage.getItem(TEXT_SIZE_KEY)).toBeNull()
  })

  it("ignores values it doesn't know", () => {
    localStorage.setItem(TEXT_SIZE_KEY, "huge")
    expect(readTextSize()).toBe("default")
    localStorage.setItem(TEXT_SIZE_KEY, "large")
    expect(readTextSize()).toBe("large")
  })
})

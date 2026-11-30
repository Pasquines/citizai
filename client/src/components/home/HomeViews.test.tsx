// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { HomeViewTabs, useHomeView } from "./HomeViews"

afterEach(() => { cleanup(); localStorage.clear() })

function Harness({ userId }: { userId: string }) {
  const [view, setView] = useHomeView(userId)
  return <><HomeViewTabs value={view} onChange={setView} /><p data-testid="view">{view}</p></>
}

it("switches views and remembers the choice per account", () => {
  const { unmount } = render(<Harness userId="u1" />)
  expect(screen.getByTestId("view").textContent).toBe("feed")
  fireEvent.click(screen.getByTestId("home-view-checklist"))
  expect(screen.getByTestId("view").textContent).toBe("checklist")
  expect(screen.getByTestId("home-view-checklist").getAttribute("aria-pressed")).toBe("true")
  unmount()
  render(<Harness userId="u1" />)
  expect(screen.getByTestId("view").textContent).toBe("checklist")
  cleanup()
  render(<Harness userId="u2" />)
  expect(screen.getByTestId("view").textContent).toBe("feed")
})

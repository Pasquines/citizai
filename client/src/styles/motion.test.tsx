import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const motionCss = readFileSync(new URL("./motion.css", import.meta.url), "utf8")
const readSource = readFileSync(new URL("../components/ArticleCard.tsx", import.meta.url), "utf8")
const dialogs = readFileSync(new URL("../components/ui/dialog.tsx", import.meta.url), "utf8")
const menus = readFileSync(new URL("../components/ui/dropdown-menu.tsx", import.meta.url), "utf8")
const popovers = readFileSync(new URL("../components/ui/popover.tsx", import.meta.url), "utf8")
const accordion = readFileSync(new URL("../components/ui/accordion.tsx", import.meta.url), "utf8")
const sheets = readFileSync(new URL("../components/ui/sheet.tsx", import.meta.url), "utf8")
const selects = readFileSync(new URL("../components/ui/select.tsx", import.meta.url), "utf8")
const routeApp = readFileSync(new URL("../App.tsx", import.meta.url), "utf8")
const authShell = readFileSync(new URL("../components/auth/AuthBrandingShell.tsx", import.meta.url), "utf8")

describe("shared motion system integration", () => {
  it("defines the shared 200ms cubic-bezier motion tokens once", () => {
    expect(motionCss).toContain("--motion-duration: 200ms")
    expect(motionCss).toContain("--motion-ease: cubic-bezier(0.2, 0, 0, 1)")
    expect(motionCss).toContain("--motion-lift: 5px")
    expect(motionCss).toContain("--motion-press: 0.97")
  })

  it("pairs icon hover with keyboard focus, gives a solid ring, and spins refresh only once", () => {
    expect(motionCss).toContain(":is(:hover, :focus-visible)")
    expect(motionCss).toContain("outline: 2px solid hsl(var(--ring))")
    expect(motionCss).toContain("citizai-refresh var(--motion-duration-icon) var(--motion-ease) 1")
    expect(motionCss).toContain(".shadcn-card:focus-within")
    expect(motionCss).not.toContain("220ms")
  })

  it("sets stronger lift, button, sidebar, link, and icon reactions", () => {
    expect(motionCss).toContain("--motion-card-shadow: 0 10px 22px")
    expect(motionCss).toContain("translateX(4px)")
    expect(motionCss).toContain("translate(3px, -3px)")
    expect(motionCss).toContain("citizai-bookmark-pop")
    expect(motionCss).toContain("transform: scaleX(1)")
    expect(motionCss).not.toContain("background-size:")
    expect(motionCss).toContain(".citizai-toolbox-icon")
    expect(motionCss).toContain("[data-sidebar=\"menu-button\"]::before")
    expect(motionCss).toContain("background-color: var(--motion-primary-hover)")
    expect(motionCss).toContain("--motion-duration-icon: 260ms")
    expect(motionCss).toContain("55% { transform: scale(1.15); }")
  })

  it("wires bookmark animation only to ArticleCard's actual saved state", () => {
    expect(readSource).toContain('aria-pressed={!!isReadLater}')
    expect(readSource).toContain('data-state={isReadLater ? "on" : "off"}')
    expect(motionCss).toContain('[data-testid^="button-read-later-"][aria-pressed="true"] .lucide-bookmark')
    expect(motionCss).not.toContain('.lucide-bookmark:hover')
  })

  it("uses motion hooks on Radix dialogs, menus, popovers and semantic accordion content", () => {
    expect(dialogs).toContain('data-motion="dialog-overlay"')
    expect(dialogs).toContain('data-motion="dialog-content"')
    expect(menus).toContain('data-motion="menu-content"')
    expect(popovers).toContain('data-motion="popover-content"')
    expect(sheets).toContain('data-motion="dialog-content"')
    expect(selects).toContain('data-motion="menu-content"')
    expect(accordion).toContain('data-motion="accordion-content"')
    expect(accordion).not.toContain("animate-accordion-down")
    expect(motionCss).toContain("@keyframes citizai-accordion-in")
    expect(motionCss).not.toMatch(/(?:transition-property|transition|animation)\s*:[^;]*\bheight\b/)
  })

  it("applies opacity entrances to route and tab changes, including public Clerk screens", () => {
    expect(routeApp).toContain('className="citizai-route-motion"')
    expect(authShell).toContain("citizai-route-motion")
    expect(motionCss).toContain(".citizai-route-motion > *")
    expect(motionCss).toContain('[data-motion="tab-content"][data-state="active"]')
  })

  it("turns off motion and spatial reactions for reduced-motion preferences", () => {
    const reducedMotion = motionCss.split("@media (prefers-reduced-motion: reduce)")[1]
    expect(reducedMotion).toBeTruthy()
    expect(reducedMotion).toContain("animation: none !important")
    expect(reducedMotion).toContain("transform: none !important")
    expect(reducedMotion).toContain("translate: none !important")
    expect(reducedMotion).toContain("scale: none !important")
    expect(reducedMotion).toContain(".location-map-alert::before")
    expect(reducedMotion).toContain(".citizai-toolbox-icon")
    expect(reducedMotion).toContain("transform: none !important")
  })
})

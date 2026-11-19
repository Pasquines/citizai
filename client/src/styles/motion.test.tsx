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
    expect(motionCss).toContain("--motion-lift: 2px")
    expect(motionCss).toContain("--motion-press: 0.98")
  })

  it("pairs icon hover with keyboard focus, gives a solid ring, and spins refresh only once", () => {
    expect(motionCss).toContain(":is(:hover, :focus-visible)")
    expect(motionCss).toContain("outline: 2px solid hsl(var(--ring))")
    expect(motionCss).toContain("citizai-refresh var(--motion-duration) var(--motion-ease) 1")
    expect(motionCss).toContain(".shadcn-card:focus-within")
    expect(motionCss).not.toContain("220ms")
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
    expect(motionCss).not.toMatch(/height\s*:/)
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
  })
})

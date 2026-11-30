import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const motionCss = readFileSync(new URL("./motion.css", import.meta.url), "utf8")
const componentMotionCss = readFileSync(new URL("./component-motion.css", import.meta.url), "utf8")
const pageMotionCss = readFileSync(new URL("./page-motion.css", import.meta.url), "utf8")
const pageMotion = readFileSync(new URL("../lib/page-motion.tsx", import.meta.url), "utf8")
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
    // Hover swaps color: berry -> ink, ink/outline -> berry with white text.
    expect(motionCss).toContain('[data-variant="outline"]::before')
    expect(motionCss).toContain("color: hsl(var(--primary-foreground));")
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
    expect(sheets).toContain('data-motion="dialog-overlay"')
    expect(sheets).toContain('data-motion="sheet-content"')
    expect(sheets).toContain('data-side={side}')
    expect(componentMotionCss).toContain('[data-motion="sheet-content"]')
    expect(componentMotionCss).toContain("animation: citizai-sheet-in var(--motion-duration)")
    expect(componentMotionCss).toContain('[data-motion="sheet-content"][data-state="closed"]')
    expect(componentMotionCss).toContain("animation-name: citizai-sheet-out")
    expect(selects).toContain('data-motion="menu-content"')
    expect(accordion).toContain('data-motion="accordion-content"')
    expect(accordion).not.toContain("animate-accordion-down")
    expect(motionCss).toContain("@keyframes citizai-accordion-in")
    expect(motionCss).not.toMatch(/(?:transition-property|transition|animation)\s*:[^;]*\bheight\b/)
  })

  it("uses content-only native and fallback route entrances, including public Clerk screens and tabs", () => {
    expect(routeApp).toContain("<PageMotionController />")
    expect(routeApp).toContain("hook={useMotionLocation}")
    expect(authShell).toContain("data-motion-page")
    expect(pageMotion).toContain("document.querySelector<HTMLElement>(\"[data-motion-page], main:not(:has([data-motion-page]))\")")
    expect(pageMotion).toContain("startViewTransition")
    expect(pageMotion).toContain("main.animate([")
    expect(pageMotionCss).toContain("view-transition-name: citizai-content")
    expect(pageMotionCss).toContain("::view-transition-new(citizai-content)")
    expect(motionCss).toContain("--motion-duration-route: 420ms")
    expect(pageMotionCss).toContain("animation: citizai-route-in var(--motion-duration-route)")
    expect(pageMotionCss).toContain("from { clip-path: inset(0 100% 0 0); opacity: 0.6; }")
    expect(pageMotionCss).toContain("to { clip-path: inset(0 0 0 0); opacity: 1; }")
    expect(pageMotionCss).toContain("background-color: hsl(var(--primary) / 0.07)")
    expect(pageMotionCss).toContain("background-color: hsl(var(--primary) / 0.14)")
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

    const reducedComponents = componentMotionCss.split("@media (prefers-reduced-motion: reduce)")[1]
    expect(reducedComponents).toBeTruthy()
    expect(reducedComponents).toContain("animation: none !important")
    expect(reducedComponents).toContain("transition-duration: 0s !important")
    expect(reducedComponents).toContain("translate: none !important")
    expect(reducedComponents).toContain("scale: none !important")
    expect(componentMotionCss).toContain('html[data-reduce-motion="true"] [data-motion]')

    const reducedPages = pageMotionCss.split("@media (prefers-reduced-motion: reduce)")[1]
    expect(reducedPages).toBeTruthy()
    expect(reducedPages).toContain("::view-transition-group(*)")
    expect(reducedPages).toContain("::view-transition-old(*)")
    expect(reducedPages).toContain("::view-transition-new(*)")
    expect(reducedPages).toContain("animation: none !important")
    expect(pageMotionCss).toContain('html[data-reduce-motion="true"]::view-transition-new(*)')
  })
})

describe("first-load intro", () => {
  it("plays once, staggers items, and respects reduced motion", () => {
    expect(pageMotionCss).toContain('html[data-intro="play"]:not([data-reduce-motion="true"]) [data-intro]')
    expect(pageMotionCss).toContain("calc(var(--intro-i, 0) * 80ms + 60ms)")
    expect(pageMotionCss).toContain("@keyframes citizai-intro-mark")
    expect(pageMotion).toContain("export function endIntro()")
    const reduced = pageMotionCss.split("@media (prefers-reduced-motion: reduce)").at(-1)
    expect(reduced).toContain("[data-intro]")
    expect(reduced).toContain("animation: none !important")
  })
})

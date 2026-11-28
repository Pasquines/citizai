# Citizai MVP Design Guidelines

## Design Approach
**Material Design System** - Following Google's Material Design principles with clean hierarchy, intuitive components, and dashboard-like functionality. This aligns with the "Google Maps for civic life" vision and provides familiarity for users.

**Updated Color Scheme** - Patriotic red and blue theme for government/civic appropriateness using #B31942 (red) and #0A3161 (blue).

## Core Design Elements

### Color Palette
**Primary Colors:**
- Light Mode: 342 75% 40% (Patriotic Red #B31942)
- Dark Mode: 342 75% 55% (Lighter red for contrast)
- Secondary: 213 81% 21% (Patriotic Blue #0A3161)

**Secondary/Surface Colors:**
- Light surfaces: 0 0% 98% (Near white)
- Dark surfaces: 220 13% 18% (Dark blue-gray)
- Card backgrounds: Light mode 0 0% 100%, Dark mode 220 13% 22%

**Accent Colors:**
- Success states: 142 71% 45% (Green for civic engagement)
- Warning/highlights: 45 93% 58% (Amber for important civic info)

### Typography
**Font Family:** Roboto (Google's modern, readable typeface)
- Headlines: Roboto, 600 weight
- Body text: Roboto, 400 weight
- UI elements: Roboto, 500 weight
- Captions: Roboto, 400 weight, smaller sizes

### Layout System
**Spacing Units:** Tailwind units of 2, 4, 6, 8, 12, 16
- Component padding: p-4, p-6
- Section margins: mb-8, mt-12
- Grid gaps: gap-4, gap-6
- Container max-width: max-w-6xl with mx-auto

### Component Library

**Navigation:**
- Clean header with logo, user avatar, preferences button
- Tabbed interface using Shadcn/UI Tabs component
- Breadcrumb navigation for onboarding steps

**Cards & Content:**
- Material-style elevated cards with subtle shadows
- Article cards with clear typography hierarchy
- Interest tags as small, rounded badges with primary color
- Source attribution with muted text styling

**Forms & Inputs:**
- Shadcn/UI form components with Material Design styling
- Multi-step onboarding with progress indicators
- Checkbox groups for interests and sources selection
- Location input with clear validation states

**Modals & Overlays:**
- AI summary modal with clean typography and easy dismissal
- Preferences update modal with organized sections
- Loading states for API calls with subtle spinners

**Buttons & Actions:**
- Primary buttons: Filled style with primary color
- Secondary buttons: Outlined style
- "Summarize" buttons: Compact, secondary style
- Floating action button for quick access to preferences

## Key Design Principles

1. **Civic Authority:** Clean, trustworthy appearance that conveys reliability
2. **Information Hierarchy:** Clear visual distinction between headlines, summaries, and metadata
3. **Personalization Visibility:** User interests clearly shown as matched tags on articles
4. **Dashboard Efficiency:** Dense but readable information layout similar to Google services
5. **Accessibility First:** High contrast ratios, clear focus states, semantic structure

## Specific Implementation Notes

- Use Shadcn/UI components exclusively for consistency
- Implement proper loading states for all API calls
- Include empty states with helpful messaging for new users
- Ensure keyboard navigation works seamlessly throughout
- Match Google's subtle animation patterns (minimal, purposeful motion)

This design creates a professional, government-ready interface that users will trust for civic information while maintaining the familiar usability patterns of Google's ecosystem.

## Motion

- Use the shared `client/src/styles/motion.css` tokens: 200ms (160ms for quick controls, 250ms for public-page sections, 260ms for icon reactions), `cubic-bezier(0.2, 0, 0, 1)`, 5px card/tile lift, and 0.97 button/tile press scale (0.99 on cards). Reuse tokens instead of per-widget timings; no springs or bouncy overshoot.
- Hover remains calm but unmistakable: cards and civic toolbox tiles lift 4–6px with a soft visible shadow and darker border; toolbox icons gain a light primary-colored circular field. Buttons lift slightly and use a darker primary hover (lighter in dark mode for contrast), darker secondary hover, or lightly tinted outline hover. Press settles with a small scale-down.
- Animate only compositor transforms (including translate/scale/rotate) and opacity. Color, shadow and border states change immediately, never via layout/paint interpolation. Links draw an underline left-to-right; arrow reactions slide 4px. Keyboard focus mirrors hover reactions with a visible ring. Sidebar/menu highlights fade and slide in while icons shift/accent. Disabled controls do not react.
- Icons react briefly to hover/focus (roughly 200–300ms): visible bell wiggle, send-arrow nudge, share lift, search tilt, 3px external-link nudge, and one full refresh turn. Saved bookmarks fill/pop from actual saved state. Theme glyphs and disclosure chevrons rotate; the language selection pill slides.
- **Page navigation:** Wouter uses `useMotionLocation` and `PageMotionController` in `client/src/lib/page-motion.tsx`. Use ordinary Wouter links/navigation; do not add per-page keyed animation wrappers. Supported browsers use `document.startViewTransition`; only the route's single semantic `main` has a snapshot name. Root/chrome snapshots and snapshot rectangle dimensions never animate, keeping headers/sidebar/footer steady. An unsupported, failed or skipped transition must still commit navigation exactly once. The fallback immediately renders the destination and gives its content a 250ms opacity/4px translate entrance; content never waits off-screen for an exit.
- Do not stack zero-opacity section reveals inside route transitions: browser snapshots can freeze their invisible first frame. Existing public-section reveal classes are retained but route motion replaces their entrance; content is always readable when captured. The auth shell marks only its inner content, not its header, as the transition surface.
- **Scroll and focus:** new navigation starts at the top (or requested anchor), replacement navigation retains its position, and Back/Forward restores the previous route position, including a short bounded retry while list data loads. Wheel/touch/keyboard input cancels restoration retries. Focus moves to `main` on forward navigation without scrolling it again. Never add nested feed scroll containers to implement motion.
- **Components:** Radix dialogs/sheets slide/fade on both open and close using their existing presence lifecycle. Menus/popovers scale from the trigger's Radix transform origin, without replacing their positioning transforms; toasts slide/fade. Accordion space opens normally while disclosure content fades/scales; never tween height or grid tracks. Tabs and sidebar selections use measured decorative indicators animated only with transforms/opacity. Geometry measurements belong in a batched animation frame; preserve semantic active state, labels, focus and hit targets.
- **First-load lists:** add `data-motion-list` to a real list container (optionally `data-motion-item` to its cards). The controller animates at most six initial items, 20ms apart (one eighth of the shared quick-control duration), once per route in the current app session, never on scroll, filtering, append or restored navigation. No scroll observers or long-list animation wrappers; entrances begin at readable opacity rather than hiding content. Loading placeholders use the shared `Skeleton` transform shimmer and `--motion-duration-shimmer` (1400ms), not a page-loading spinner. Keep explicit progress indicators where they communicate an ongoing action.
- **Reduced motion:** `MotionProvider` combines the device setting with the saved choice; the device's Reduce motion setting always wins. The bilingual control lives in Preferences and every public footer. Signed-in choices use the existing owned preferences API and `users.reduce_motion`; visitors use browser storage. Per-account browser caches never substitute another user's choice. Default to reduced motion until identity/preferences are known; show save errors rather than claiming success, and do not re-enable movement after a failed save. Restricted browser storage falls back to this visit with a visible explanation.
- The effective state is `html[data-reduce-motion="true"]`; honor it **and** `prefers-reduced-motion` in CSS, and use `useMotionPreference().reduced` for imperative animation. The global Framer `MotionConfig` uses this same state. Skip native snapshot transitions and cancel active decorative entrances when it changes. Stop movement, scale, staggering, shimmer, wiggles and spins; retain instant semantic/color changes and visible focus rings. Never erase structural positioning transforms. Avoid hover lifts or sticky hover states on touch devices.
- For existing development databases, apply the additive `migrations/0004_motion_preference.sql` using `NODE_ENV=development npx tsx scripts/migrate-motion-preference.ts`. It adds one default-false preference without changing existing choices; it is not a startup migration or a deployment hook.
- Prefer shared CSS selectors and explicit `data-motion` hooks on primitives. State-specific effects (such as saved bookmarks) must use the existing semantic state; do not add observers or wrap repeated feed items in animation libraries.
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
- Animate only transforms, opacity, colors, shadows, and border-color. Links draw an underline left-to-right; arrow reactions slide 4px. Keyboard focus mirrors hover reactions with a visible ring. Sidebar/menu highlights fade and slide in while icons shift/accent. Disabled controls do not react.
- Icons react briefly to hover/focus (roughly 200–300ms): visible bell wiggle, send-arrow nudge, share lift, search tilt, 3px external-link nudge, and one full refresh turn. Saved bookmarks fill/pop from actual saved state. Theme glyphs and disclosure chevrons rotate; the language selection pill slides.
- Radix dialogs and menus fade/scale briefly without replacing their positioning transforms. Accordion disclosure uses opacity and a slight scale instead of animating height. Route/tab changes may use a single short opacity entrance; never stagger long lists or animate on scroll.
- Honor `prefers-reduced-motion`: stop spatial motion and animation, spins, pulses, map waves, and entry/exit movement while retaining immediate color states and a visible focus ring. Avoid hover lifts or sticky hover states on touch devices.
- Prefer shared CSS selectors and explicit `data-motion` hooks on primitives. State-specific effects (such as saved bookmarks) must use the existing semantic state; do not add observers or wrap repeated feed items in animation libraries.
# About page visuals

The inline diagrams, principle icons and comparison belong to the public,
bilingual `/about` page. The graphics are labeled schematics, not geographic
maps. Alerts are marked as planned, not available today.

## Screenshot provenance

The English and Spanish images in `client/public/images/about/` were captured
from the running development app in light mode on November 28, 2026:

- **Feed:** real public RSS stories displayed by the real feed component,
  using its ordinary client-side search. No article text, data or ordering was
  changed. Publisher/source attribution remains visible.
- **Bills:** the real bill-search entry dialog, before searching. No invented
  bills, numbers, sponsors or statuses are shown.
- **Calendar:** the real calendar component with clearly labeled fictional demo
  events supplied only in that browser. These events were not stored in the
  database and are not actual scheduled meetings.

All captures use the guarded, dedicated Clerk development test identity.
Account headers, account names, email addresses, personal calendars and private
user data are excluded. Unchanged public news excerpts can mention public
figures. Authentication state is never saved. Application writes are
blocked by the capture browser, so no paid AI requests or RSS imports run.
The image captions and alternative text identify the demo calendar.

The developer-only `e2e/capture-about.ts` reproduces the captures. It requires
the existing signed-in test-access safeguards, a running development app,
the packaged Chromium executable and ImageMagick. It must not target production:

```sh
NODE_ENV=development node --import tsx e2e/capture-about.ts
```

Raw captures stay under ignored `generated-artifacts/about-captures/`.
Only stripped, optimized 720px and 1440px WebP variants are shipped. Below-fold
images declare their dimensions, use responsive sources and load lazily.
Public news excerpts remain attributable to their original publishers; they
are not relicensed by the repository's MIT code license.

## Partner credit

The design partner is **Opsin**. Source comments mark its future link location
on About, Partnerships and in the README. Do not guess or add a destination
until the partner supplies it.

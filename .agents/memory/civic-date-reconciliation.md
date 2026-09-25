---
name: Civic date reconciliation
description: Why civic starter dates are recomputed for display instead of mutating historical seed rows
---

Recompute verified starter dates when serving the calendar, and suppress obsolete system-created seed entries in the response rather than deleting them automatically. Preserve user-created events even when their titles resemble a starter event.

**Why:** Earlier seed endpoints persisted fixed or incorrect dates, while the newer seeder only inserts missing rows. An additive re-seed would leave wrong dates visible, but automatically deleting old database records could remove information someone relies on. Display-time reconciliation fixes the user-facing risk without destructive data changes.

**How to apply:** When changing starter event rules or adding historical seed labels, ensure the calendar response cannot show both the obsolete row and its corrected event. Treat database cleanup as a separately reviewed operation; do not infer that a saved user event is a starter solely from its title.
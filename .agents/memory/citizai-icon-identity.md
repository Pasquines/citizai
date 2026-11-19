---
name: Citizai icon identity
description: The approved mark for favicon and app-icon generation, distinct from the old generic square C.
---

Use the user's uploaded black circular Citizai mark for favicons and app icons without redrawing or changing its shape. The older blue/red square C is a different mark, not an alternate approved icon.

**Why:** The user required the uploaded image as the source without redrawing it, then explicitly requested a near-white version of the identical shape for dark browser tabs.

**How to apply:** Browser favicons must follow the browser's `prefers-color-scheme`: black for light tabs and near-white for dark tabs, with only the color changing. Use an adaptive SVG with the original PNG as its embedded alpha mask, plus transparent light/dark PNG fallbacks. Home-screen icons may remain single-version on solid backgrounds with platform padding; do not trace or redraw the mark.

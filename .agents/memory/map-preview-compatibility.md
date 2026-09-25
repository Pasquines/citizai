---
name: Map preview compatibility
description: Non-obvious constraints when adding keyless location maps to the homepage preview.
---

Use a browser-compatible 2D raster map when the visual background needs to work in the Replit preview, and inspect actual tiles rather than relying on a successful HTTP status.

**Why:** The preview browser could not initialize a MapLibre map because it lacked WebGL2. A publicly reachable Carto no-label raster URL returned HTTP 200 but embedded an “API KEY REQUIRED” watermark in its tiles. Neither condition was apparent from a successful build or HTTP check.

**How to apply:** For future map provider changes, inspect a tile at a real coordinate and check the running preview before delivery. Preserve readable attribution and evaluate text contrast independently; a map opacity cap alone does not guarantee WCAG contrast.
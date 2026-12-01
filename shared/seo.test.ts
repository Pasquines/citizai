import { describe, expect, it } from "vitest"
import { seoFor, seoTags, sitemapXml } from "./seo"

describe("seo", () => {
  it("gives each public page its own title, canonical and share image", () => {
    const about = seoTags("/about?x=1")
    expect(about).toContain("<title>About Citizai</title>")
    expect(about).toContain('<link rel="canonical" href="https://citiz.ai/about" />')
    expect(about).toContain('<meta property="og:image" content="https://citiz.ai/og/about.png" />')
    expect(about).toContain('<meta name="twitter:card" content="summary_large_image" />')
    expect(about).not.toContain("noindex")
  })

  it("adds structured data on the home page only", () => {
    expect(seoTags("/")).toContain('"@type":"WebSite"')
    expect(seoTags("/about")).not.toContain("application/ld+json")
  })

  it("keeps sign-in and unknown pages out of search", () => {
    expect(seoFor("/sign-in/factor-one").noindex).toBe(true)
    expect(seoFor("/nope").title).toBe("Page not found | Citizai")
    expect(seoTags("/saved")).toContain('<meta name="robots" content="noindex" />')
  })

  it("lists only public pages in the sitemap", () => {
    const xml = sitemapXml("2026-12-01")
    expect(xml).toContain("<loc>https://citiz.ai/</loc>")
    expect(xml).toContain("<loc>https://citiz.ai/partners/funders</loc>")
    expect(xml).not.toContain("sign-in")
  })

  it("escapes quotes in attributes", () => {
    expect(seoTags("/")).not.toMatch(/content="[^"]*"[^ />]/)
  })
})

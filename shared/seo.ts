// Page titles, descriptions and share images. The server writes these into the
// HTML so link previews (Bluesky, Facebook, Slack, iMessage…) and search engines
// see them without running JavaScript; the client keeps them in sync as you navigate.
export const SITE_URL = "https://citiz.ai"
export const SITE_NAME = "Citizai"

export type PageSeo = { path: string; title: string; description: string; image: string; imageAlt: string; noindex?: boolean }

const HOME_DESCRIPTION = "Citizai helps people keep up with everyday civic life: public meetings, legislation, road closures, and chances to comment. Free and open source, by Pasquines and Opsin."

const pages: PageSeo[] = [
  { path: "/", title: "Citizai: your guide to civic life", description: HOME_DESCRIPTION, image: "/og/home.png", imageAlt: "Citizai: your guide to civic life" },
  { path: "/about", title: "About Citizai", description: "Citizai helps people keep up with everyday civic life: public meetings, legislation, road closures, and chances to comment, outside the noise of social media.", image: "/og/about.png", imageAlt: "Citizai: civic life, in one calm place" },
  { path: "/get-involved", title: "Get involved | Citizai", description: "Citizai is free and open source. It gets better when people who know their communities pitch in. Pick something to help with, or write to us.", image: "/og/get-involved.png", imageAlt: "Help build civic information for your community" },
  { path: "/partners", title: "Partner with Citizai", description: "Citizai is a free, open-source civic-information app made by Pasquines, a nonprofit newsroom covering the US territories since 2013, with Opsin.", image: "/og/partners.png", imageAlt: "Partner with Citizai" },
  { path: "/partners/newsrooms", title: "For local and community newsrooms | Citizai", description: "Local reporting belongs beside the public information it helps explain. Citizai can surface newsroom RSS stories alongside official civic information for residents.", image: "/og/partners.png", imageAlt: "Partner with Citizai" },
  { path: "/partners/governments", title: "For public offices and legislatures | Citizai", description: "Citizai helps residents find civic information and links them to official sources. Clear, machine-readable public information makes that work easier.", image: "/og/partners.png", imageAlt: "Partner with Citizai" },
  { path: "/partners/civic-organizations", title: "For civic and community organizations | Citizai", description: "Civic information is most useful when people can turn it into a practical next step. Organizations can help residents find events, deadlines, guides, and clear action checklists.", image: "/og/partners.png", imageAlt: "Partner with Citizai" },
  { path: "/partners/developers", title: "For developers and open-source adopters | Citizai", description: "Citizai is open-source software under the MIT License. Developers can reuse the code, self-host it, or contribute to the project.", image: "/og/partners.png", imageAlt: "Partner with Citizai" },
  { path: "/privacy", title: "Privacy policy | Citizai", description: "Citizai is a free, open-source civic information tool made by Pasquines and Opsin. This policy explains what Citizai collects, why, and what you control.", image: "/og/home.png", imageAlt: "Citizai: your guide to civic life" },
  { path: "/terms", title: "Terms of use | Citizai", description: "These terms cover your use of citiz.ai and the Citizai app, run by Pasquines and Opsin.", image: "/og/home.png", imageAlt: "Citizai: your guide to civic life" },
  { path: "/partners/funders", title: "For funders and supporters | Citizai", description: "Support helps Pasquines continue nonprofit civic-information work and develop Citizai as a free, open-source public resource.", image: "/og/partners.png", imageAlt: "Partner with Citizai" },
]

/** Public pages, in sitemap order. */
export const publicPaths = pages.map(page => page.path)

const PRIVATE = /^\/(sign-in|sign-up|onboarding|saved|actions|calendar|help|resources|welcome)(\/|$)/

export function seoFor(pathname: string): PageSeo {
  const path = (pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/").toLowerCase()
  const page = pages.find(entry => entry.path === path)
  if (page) return page
  // Signed-in tools and unknown paths share the home preview but stay out of search.
  return { ...pages[0], path, noindex: true, title: PRIVATE.test(path) ? pages[0].title : "Page not found | Citizai" }
}

const escape = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** The <head> tags for a path. */
export function seoTags(pathname: string): string {
  const page = seoFor(pathname)
  const url = SITE_URL + (page.path === "/" ? "/" : page.path)
  const image = SITE_URL + page.image
  const tags = [
    `<title>${escape(page.title)}</title>`,
    `<meta name="description" content="${escape(page.description)}" />`,
    page.noindex ? `<meta name="robots" content="noindex" />` : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:locale:alternate" content="es_US" />`,
    `<meta property="og:title" content="${escape(page.title)}" />`,
    `<meta property="og:description" content="${escape(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escape(page.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escape(page.title)}" />`,
    `<meta name="twitter:description" content="${escape(page.description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<meta name="twitter:image:alt" content="${escape(page.imageAlt)}" />`,
  ]
  if (page.path === "/") {
    const data = {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: `${SITE_URL}/`, name: SITE_NAME, description: HOME_DESCRIPTION, inLanguage: ["en", "es"], publisher: { "@id": `${SITE_URL}/#organization` } },
        { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: `${SITE_URL}/`, logo: `${SITE_URL}/citizai-icon-512.png`,
          sameAs: ["https://bsky.app/profile/citiz.ai", "https://www.instagram.com/citizai", "https://www.threads.com/@citizai", "https://www.facebook.com/profile.php?id=61581947292813", "https://github.com/Pasquines/citizai"],
          parentOrganization: { "@type": "NewsMediaOrganization", name: "Pasquines", url: "https://pasquines.us" } },
      ],
    }
    tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`)
  }
  return tags.join("\n    ")
}

export function sitemapXml(lastmod = new Date().toISOString().slice(0, 10)): string {
  const urls = publicPaths.map(path => `  <url><loc>${SITE_URL}${path === "/" ? "/" : path}</loc><lastmod>${lastmod}</lastmod></url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`
}

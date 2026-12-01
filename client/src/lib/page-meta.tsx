import { useEffect } from "react"
import { useLocation } from "wouter"
import { SITE_URL, seoFor } from "@shared/seo"

function setMeta(selector: string, create: () => HTMLElement, attr: string, value: string | null) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (value == null) { el?.remove(); return }
  if (!el) { el = create(); document.head.appendChild(el) }
  el.setAttribute(attr, value)
}

/** Keeps the tab title, description and canonical link in step with the route.
 *  The server writes the same tags into the first page load for crawlers. */
export function PageMeta() {
  const [location] = useLocation()
  useEffect(() => {
    const page = seoFor(location)
    document.title = page.title
    setMeta('meta[name="description"]', () => Object.assign(document.createElement("meta"), { name: "description" }), "content", page.description)
    setMeta('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href",
      page.noindex ? null : SITE_URL + (page.path === "/" ? "/" : page.path))
    setMeta('meta[name="robots"]', () => Object.assign(document.createElement("meta"), { name: "robots" }), "content", page.noindex ? "noindex" : null)
  }, [location])
  return null
}

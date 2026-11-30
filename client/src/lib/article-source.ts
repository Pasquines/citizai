/**
 * Google Alerts wraps each story in a google.com redirect, and its feed name
 * ("Google Alert - …") is not where the story was published. Show and link the
 * real publisher instead.
 */
export function resolveArticleSource(url: string, source: string): { url: string; source: string } {
  let real = url
  try {
    const parsed = new URL(url)
    if (/(^|\.)google\.[a-z.]+$/.test(parsed.hostname) && parsed.pathname === "/url") {
      real = parsed.searchParams.get("url") || parsed.searchParams.get("q") || url
    }
  } catch { /* Keep the original link. */ }
  if (!/google alert/i.test(source) && real === url) return { url, source }
  try {
    return { url: real, source: new URL(real).hostname.replace(/^www\./, "") }
  } catch {
    return { url: real, source }
  }
}

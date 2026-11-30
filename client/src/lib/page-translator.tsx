import { useEffect } from "react"
import { useReadingLanguage } from "@/components/auth/auth-language"

// Translates the visible interface into Samoan or Chamorro. Menus and pages
// are written in English and Spanish; for these two languages the page text
// is sent to /api/ui-translate (cached for everyone) and swapped in place.
const TRANSLATED = new Set(["sm", "ch"])
const SKIP = "script,style,noscript,code,pre,textarea,input,select,[translate='no'],.notranslate,[contenteditable='true']"
const ATTRS = ["placeholder", "aria-label", "title"] as const
const BATCH = 100

type Item = { node: Text } | { el: Element; attr: string }

export function PageTranslator() {
  const lang = useReadingLanguage()
  useEffect(() => {
    if (!TRANSLATED.has(lang)) return
    const root = document.body
    const html = document.documentElement
    const previousLang = html.lang
    const cache = new Map<string, string>(loadCache(lang))
    const originalText = new Map<Text, string>()
    const originalAttr = new Map<Element, Map<string, string>>()
    let applying = false
    let cancelled = false
    const requested = new Set<string>() // each string is asked for once per visit
    let observer: MutationObserver | undefined
    let timer: number | undefined
    let inflight = 0

    const wanted = (text: string) => /\p{L}/u.test(text) && text.trim().length > 1
    const translatedValue = (original: string) => {
      const core = original.trim()
      const hit = cache.get(core)
      return hit ? original.replace(core, hit) : undefined
    }

    function collect(scope: Node, pending: Set<string>, items: Item[]) {
      const start = scope.nodeType === Node.ELEMENT_NODE ? scope as Element : scope.parentElement
      if (!start || start.closest(SKIP)) return
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
      let node: Node | null = walker.currentNode
      while (node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as Element
          if (el.matches(SKIP)) { node = nextOutside(walker, el); continue }
          for (const attr of ATTRS) {
            const value = el.getAttribute(attr)
            if (!value || !wanted(value)) continue
            const known = originalAttr.get(el)?.get(attr)
            if (known !== undefined && value === translatedValue(known)) continue
            if (!originalAttr.has(el)) originalAttr.set(el, new Map())
            originalAttr.get(el)!.set(attr, value)
            pending.add(value.trim()); items.push({ el, attr })
          }
        } else {
          const text = node as Text
          const value = text.nodeValue ?? ""
          if (wanted(value)) {
            const known = originalText.get(text)
            if (!(known !== undefined && value === translatedValue(known))) {
              originalText.set(text, value)
              pending.add(value.trim()); items.push({ node: text })
            }
          }
        }
        node = walker.nextNode()
      }
    }

    function apply(items: Item[]) {
      applying = true
      for (const item of items) {
        if ("node" in item) {
          const next = translatedValue(originalText.get(item.node) ?? "")
          if (next && item.node.nodeValue !== next) item.node.nodeValue = next
        } else {
          const next = translatedValue(originalAttr.get(item.el)?.get(item.attr) ?? "")
          if (next) item.el.setAttribute(item.attr, next)
        }
      }
      observer?.takeRecords() // our own edits must not trigger another pass
      applying = false
    }

    async function run(scopes: Node[], dim = false) {
      const pending = new Set<string>()
      const items: Item[] = []
      for (const scope of scopes) collect(scope, pending, items)
      apply(items) // cached strings swap in immediately
      const missing = [...pending].filter(text => !cache.has(text) && !requested.has(text))
      if (!missing.length) return
      missing.forEach(text => requested.add(text))
      inflight += 1
      if (dim) html.classList.add("citizai-translating")
      try {
        for (let i = 0; i < missing.length && !cancelled; i += BATCH) {
          const response = await fetch("/api/ui-translate", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lang, strings: missing.slice(i, i + BATCH) }),
          })
          if (!response.ok) break
          const body = await response.json() as { translations?: Record<string, string> }
          for (const [source, target] of Object.entries(body.translations ?? {})) cache.set(source, target)
          if (!cancelled) apply(items)
        }
        saveCache(lang, cache)
      } catch { /* Leave English in place if translation is unavailable. */ }
      finally {
        inflight -= 1
        if (!inflight) html.classList.remove("citizai-translating")
      }
    }

    const queued = new Set<Node>()
    observer = new MutationObserver(records => {
      if (applying) return
      for (const record of records) {
        if (record.type === "characterData") queued.add(record.target)
        else if (record.type === "attributes") queued.add(record.target)
        else record.addedNodes.forEach(node => queued.add(node))
      }
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        const scopes = [...queued].filter(node => node.isConnected); queued.clear()
        if (scopes.length) void run(scopes)
      }, 120)
    })

    html.lang = lang
    void run([root], true)
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] })

    return () => {
      cancelled = true
      observer?.disconnect()
      window.clearTimeout(timer)
      applying = true
      originalText.forEach((value, node) => { if (node.isConnected) node.nodeValue = value })
      originalAttr.forEach((attrs, el) => attrs.forEach((value, attr) => el.setAttribute(attr, value)))
      applying = false
      html.classList.remove("citizai-translating")
      html.lang = previousLang
    }
  }, [lang])
  return null
}

function nextOutside(walker: TreeWalker, el: Element): Node | null {
  let node: Node | null = el
  while (node) {
    if (node.nextSibling) { walker.currentNode = node.nextSibling; return node.nextSibling }
    node = node.parentNode
    if (!node || node === walker.root) return null
  }
  return null
}

const cacheKey = (lang: string) => `citizai-ui-translations:${lang}`
function loadCache(lang: string): Array<[string, string]> {
  try { return Object.entries(JSON.parse(sessionStorage.getItem(cacheKey(lang)) || "{}")) } catch { return [] }
}
function saveCache(lang: string, cache: Map<string, string>) {
  try { sessionStorage.setItem(cacheKey(lang), JSON.stringify(Object.fromEntries(cache))) } catch { /* Storage full or unavailable. */ }
}

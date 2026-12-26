// Citizai tools that keep data only in this browser (notes, goals, watched bills…)
// all use keys that start with "citizai". These helpers let a reader take that
// data with them or clear it along with their account.

const PREFIX = "citizai"

function keys(): string[] {
  try {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k): k is string => !!k && k.startsWith(PREFIX))
  } catch { return [] }
}

export function browserData(): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of keys().sort()) {
    const raw = localStorage.getItem(key)
    try { out[key] = raw == null ? null : JSON.parse(raw) } catch { out[key] = raw }
  }
  return out
}

export function clearBrowserData() {
  for (const key of keys()) {
    try { localStorage.removeItem(key) } catch { /* storage unavailable */ }
  }
}

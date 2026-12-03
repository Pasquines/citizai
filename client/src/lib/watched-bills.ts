// The reader's bill watchlist, kept in this browser only (never sent to Citizai).

export interface WatchedBill {
  id: string
  name: string
  url?: string
  notes?: string
  addedAt: string
}

export const WATCHED_BILLS_KEY = "citizai-watched-bills"
export const WATCHED_BILLS_EVENT = "citizai-watched-bills-changed"
const MAX = 20

export function readWatchedBills(): WatchedBill[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(WATCHED_BILLS_KEY) || "[]")
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

function write(bills: WatchedBill[]) {
  try { localStorage.setItem(WATCHED_BILLS_KEY, JSON.stringify(bills)) } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event(WATCHED_BILLS_EVENT))
}

export function isWatched(bills: WatchedBill[], name: string, url?: string) {
  const key = name.trim().toLowerCase()
  return bills.some(b => (url && b.url === url) || b.name.trim().toLowerCase() === key)
}

export function watchBill(name: string, url?: string): WatchedBill[] {
  const bills = readWatchedBills()
  if (!name.trim() || isWatched(bills, name, url)) return bills
  const bill: WatchedBill = { id: crypto.randomUUID(), name: name.trim(), addedAt: new Date().toISOString(), ...(url ? { url } : {}) }
  const next = [bill, ...bills].slice(0, MAX)
  write(next)
  return next
}

export function unwatchBill(id: string): WatchedBill[] {
  const next = readWatchedBills().filter(b => b.id !== id)
  write(next)
  return next
}

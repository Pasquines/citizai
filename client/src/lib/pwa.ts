// Install support: registers the service worker (production only) and keeps the
// browser's install prompt so a button can offer it later.

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }

let deferred: InstallPrompt | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach(listener => listener())

export function startPwa() {
  if (typeof window === "undefined") return
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault()
    deferred = event as InstallPrompt
    notify()
  })
  window.addEventListener("appinstalled", () => { deferred = null; notify() })
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(error => console.warn("Service worker not registered:", error))
    })
  }
}

export const canInstall = () => deferred !== null
export function onInstallChange(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export async function promptInstall() {
  if (!deferred) return false
  const prompt = deferred
  deferred = null
  notify()
  await prompt.prompt()
  return (await prompt.userChoice).outcome === "accepted"
}

/** iPhone and iPad Safari have no install prompt; people add the site from the Share menu. */
export function isIosBrowser(ua = typeof navigator === "undefined" ? "" : navigator.userAgent) {
  const standalone = typeof navigator !== "undefined" && (navigator as Navigator & { standalone?: boolean }).standalone === true
  return /iPhone|iPad|iPod/.test(ua) && !standalone
}

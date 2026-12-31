// Text size for this device: bigger text everywhere, by scaling the page's root font size (Tailwind sizes
// and spacing are in rem, so they grow with it). Kept in this browser, like the light/dark theme. index.html
// applies the saved size before the page draws, so text doesn't jump.

export const TEXT_SIZE_KEY = "citizai-text-size"
export const TEXT_SIZES = ["default", "large", "larger"] as const
export type TextSize = typeof TEXT_SIZES[number]

const listeners = new Set<(size: TextSize) => void>()

export function readTextSize(): TextSize {
  try {
    const saved = localStorage.getItem(TEXT_SIZE_KEY)
    return (TEXT_SIZES as readonly string[]).includes(saved ?? "") ? saved as TextSize : "default"
  } catch { return "default" }
}

export function applyTextSize(size: TextSize, root: HTMLElement = document.documentElement) {
  if (size === "default") delete root.dataset.textSize
  else root.dataset.textSize = size
}

export function setTextSize(size: TextSize) {
  try {
    if (size === "default") localStorage.removeItem(TEXT_SIZE_KEY)
    else localStorage.setItem(TEXT_SIZE_KEY, size)
  } catch { /* Applies for this visit only. */ }
  applyTextSize(size)
  listeners.forEach(listener => listener(size))
}

export function onTextSizeChange(listener: (size: TextSize) => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

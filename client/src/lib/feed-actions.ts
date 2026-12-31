import { icsEvent, icsFileName, type CalendarFileEvent } from "@shared/feed-cards"

// Actions on interactive feed cards that run in the reader's browser: calendar files, sharing,
// and whether this device gets push alerts (for phone reminders).

/** Downloads one event as an .ics file, with an alarm when the reader chose a reminder time. */
export function downloadCalendarFile(event: CalendarFileEvent, alarmAt?: Date | null) {
  const blob = new Blob([icsEvent(event, alarmAt)], { type: "text/calendar;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = icsFileName(event.title)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Opens the device's share sheet, or copies the link where there isn't one. */
export async function shareLink(title: string, url: string): Promise<"shared" | "copied" | "failed"> {
  const absolute = new URL(url, window.location.origin).toString()
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, url: absolute })
      return "shared"
    } catch (error) {
      if ((error as { name?: string }).name === "AbortError") return "shared"
    }
  }
  try {
    await navigator.clipboard.writeText(absolute)
    return "copied"
  } catch {
    return "failed"
  }
}

/** Whether this device has push alerts on, so a reminder can come as a phone alert. */
export async function pushOnThisDevice(): Promise<boolean> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) return false
  try {
    const key = await fetch("/api/push/key")
    if (!key.ok) return false
    const registration = await navigator.serviceWorker.getRegistration()
    return !!(await registration?.pushManager.getSubscription())
  } catch {
    return false
  }
}

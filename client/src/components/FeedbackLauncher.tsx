import { useEffect, useState } from "react"
import { useLocation } from "wouter"
import { MessageSquareText } from "lucide-react"
import { Button } from "@/components/ui/button"
import FeedbackDialog from "@/components/FeedbackDialog"
import { useAuthLanguage } from "@/components/auth/auth-language"

/** A floating "Feedback" button on every page. It slides in shortly after a page
 *  loads, steps aside while the footer (with its own "Send feedback") is on screen,
 *  and while the reader scrolls down so it never sits on the text being read.
 *  Scrolling back up brings it back. */
export default function FeedbackLauncher() {
  const language = useAuthLanguage()
  const es = language === "es"
  const [location] = useLocation()
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [footerInView, setFooterInView] = useState(false)
  const [readingDown, setReadingDown] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1200)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    let frame = 0
    let lastY = window.scrollY
    const check = () => {
      frame = 0
      const footer = document.querySelector("footer.citizai-footer")
      setFooterInView(!!footer && footer.getBoundingClientRect().top < window.innerHeight - 24)
      const y = window.scrollY
      // Ignore small moves so a resting thumb doesn't make it flicker.
      if (y < 120) setReadingDown(false)
      else if (y - lastY > 8) setReadingDown(true)
      else if (lastY - y > 8) setReadingDown(false)
      if (Math.abs(y - lastY) > 8 || y < 120) lastY = y
    }
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(check) }
    schedule()
    // Pages render their footer after data loads, so look again shortly after a route change.
    const late = window.setTimeout(schedule, 800)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      window.clearTimeout(late)
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [location])

  const visible = ready && !footerInView && !readingDown && !open
  const label = es ? "Enviar comentarios" : "Send feedback"

  return (
    <>
      <Button
        type="button"
        className="citizai-feedback-launcher"
        data-visible={visible}
        aria-hidden={!visible}
        tabIndex={visible ? 0 : -1}
        aria-label={label}
        title={label}
        onClick={() => setOpen(true)}
        data-testid="feedback-launcher"
      >
        <MessageSquareText aria-hidden="true" />
        <span className="citizai-feedback-launcher-label">{es ? "Comentarios" : "Feedback"}</span>
      </Button>
      <FeedbackDialog open={open} onOpenChange={setOpen} language={language} />
    </>
  )
}

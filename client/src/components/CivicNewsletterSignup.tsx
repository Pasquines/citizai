import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Mail, Check } from "lucide-react"

export default function CivicNewsletterSignup() {
  const [email, setEmail] = useState("")
  const [done, setDone] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    // Store locally — future integration point for real email service
    const subs = JSON.parse(localStorage.getItem("citizai-newsletter-subs") || "[]")
    subs.push({ email: email.trim(), date: new Date().toISOString() })
    localStorage.setItem("citizai-newsletter-subs", JSON.stringify(subs))
    setDone(true)
  }

  return (
    <Card className="border-foreground/20 bg-gradient-to-br from-foreground/5 to-[#B31942]/5">
      <CardContent className="pt-4 pb-4">
        {done ? (
          <div className="flex items-center gap-3">
            <Check className="h-5 w-5 text-green-600 shrink-0" />
            <div>
              <p className="font-medium text-sm">You're subscribed!</p>
              <p className="text-xs text-muted-foreground">We'll send civic updates and important deadline reminders.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-foreground shrink-0" />
              <p className="text-sm font-medium">Get civic updates by email</p>
            </div>
            <p className="text-xs text-muted-foreground">Important civic deadlines, election reminders, and local news digests.</p>
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="text-sm"
                required
              />
              <Button type="submit" size="sm">
                Subscribe
              </Button>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

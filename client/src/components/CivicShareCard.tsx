import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Share2, Check, Copy } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"

interface CivicShareCardProps {
  positions: number
  reports: number
  followedIssues: number
  location?: string
}

export default function CivicShareCard({ positions, reports, followedIssues, location }: CivicShareCardProps) {
  const ui = useInterfaceCopy()
  const [copied, setCopied] = useState(false)

  const text = ui(
    `I'm an active Citizai user! I've taken ${positions} civic position${positions !== 1 ? "s" : ""}, reported ${reports} issue${reports !== 1 ? "s" : ""}, and follow ${followedIssues} civic issue${followedIssues !== 1 ? "s" : ""}${location ? ` in ${location}` : ""}. Join me at citizai.app`,
    `¡Participo activamente en Citizai! He registrado ${positions} postura${positions !== 1 ? "s" : ""}, reportado ${reports} problema${reports !== 1 ? "s" : ""} y sigo ${followedIssues} tema${followedIssues !== 1 ? "s" : ""} cívico${followedIssues !== 1 ? "s" : ""}${location ? ` en ${location}` : ""}. Únete en citizai.app`,
  )

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: ui("My Civic Profile — Citizai", "Mi perfil cívico — Citizai"), text, url: "https://citizai.app" })
        return
      } catch { /* user cancelled */ }
    }
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">{ui("Share your civic profile", "Comparte tu perfil cívico")}</p>
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{text}</p>
          </div>
          <Button variant="outline" size="sm" onClick={share} className="shrink-0">
            {copied ? <Check className="h-4 w-4 mr-1.5 text-green-600" /> : <Share2 className="h-4 w-4 mr-1.5" />}
            {copied ? ui("Copied!", "¡Copiado!") : ui("Share", "Compartir")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

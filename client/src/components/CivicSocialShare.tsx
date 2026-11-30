import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Share2, Twitter, Facebook, Link2, Check } from "lucide-react"
import { useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"

interface CivicSocialShareProps {
  title?: string
  text?: string
  url?: string
}

export default function CivicSocialShare({
  title = "Citizai — Civic Information Platform",
  text = "I use Citizai to stay informed on local government, contact my representatives, and track civic issues. Check it out!",
  url = "https://citizai.replit.app",
}: CivicSocialShareProps) {
  const ui = useInterfaceCopy()
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const share = (platform: string) => {
    const encodedText = encodeURIComponent(text)
    const encodedUrl = encodeURIComponent(url)
    const links: Record<string, string> = {
      twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
    }
    if (links[platform]) {
      window.open(links[platform], "_blank", "noopener,noreferrer,width=600,height=400")
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      toast({ title: ui("Link copied!", "¡Enlace copiado!") })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({ title: ui("Could not copy link", "No se pudo copiar el enlace"), variant: "destructive" })
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Share2 className="h-5 w-5 text-foreground" />
          {ui("Share Citizai", "Compartir Citizai")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          {ui("Help your community stay civically engaged. Share Citizai with friends and family.", "Ayuda a tu comunidad a participar en la vida cívica. Comparte Citizai con tus amistades y familiares.")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => share("twitter")}
            className="flex items-center gap-2"
          >
            <Twitter className="h-4 w-4" />
            Twitter / X
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => share("facebook")}
            className="flex items-center gap-2"
          >
            <Facebook className="h-4 w-4" />
            Facebook
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={copyLink}
            className="flex items-center gap-2"
          >
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Link2 className="h-4 w-4" />}
            {copied ? ui("Copied!", "¡Copiado!") : ui("Copy link", "Copiar enlace")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

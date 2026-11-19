import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Globe } from "lucide-react"
import { useMutation } from "@tanstack/react-query"
import { apiRequest, queryClient } from "@/lib/queryClient"
import { useToast } from "@/hooks/use-toast"

interface CivicLanguageToggleProps {
  currentLanguage: string
  userId?: string
}

export default function CivicLanguageToggle({ currentLanguage, userId }: CivicLanguageToggleProps) {
  const { toast } = useToast()
  const isSpanish = currentLanguage === "es"

  const mutation = useMutation({
    mutationFn: async (lang: string) => {
      if (!userId) return
      const res = await apiRequest("POST", "/api/user/preferences", { language: lang })
      return res.json()
    },
    onSuccess: (_, lang) => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/profile"] })
      toast({ title: lang === "es" ? "Idioma cambiado a español" : "Language changed to English" })
    },
    onError: () => toast({ title: "Could not update language", variant: "destructive" }),
  })

  return (
    <Card>
      <CardContent className="pt-3 pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {isSpanish ? "Idioma / Language" : "Language / Idioma"}
            </span>
          </div>
          <div className="citizai-language-switcher" data-current-language={isSpanish ? "es" : "en"}>
            <Button
              variant="ghost"
              size="sm"
              data-language-selected={!isSpanish}
              aria-pressed={!isSpanish}
              data-language-option="en"
              onClick={() => mutation.mutate("en")}
              disabled={mutation.isPending || !isSpanish}
            >
              English
            </Button>
            <Button
              variant="ghost"
              size="sm"
              data-language-selected={isSpanish}
              aria-pressed={isSpanish}
              data-language-option="es"
              onClick={() => mutation.mutate("es")}
              disabled={mutation.isPending || isSpanish}
            >
              Español
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

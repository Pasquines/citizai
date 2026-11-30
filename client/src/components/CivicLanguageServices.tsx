import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Globe, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LanguageService {
  name: string
  type: "interpretation" | "translation" | "esl-class" | "citizenship-prep" | "document-help" | "language-line" | "community-org" | "library-program"
  languages: string[]
  description: string
  cost: string
  inPerson: boolean
  phone?: boolean
  virtual?: boolean
  contactPhone?: string
  url?: string
  schedule?: string
}

interface CivicLanguageServicesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  interpretation: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  translation: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "esl-class": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "citizenship-prep": "border-[#B31942] text-[#B31942]",
  "document-help": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "language-line": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "community-org": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "library-program": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicLanguageServices({ location, language = "en" }: CivicLanguageServicesProps) {
  const [services, setServices] = useState<LanguageService[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/language-services", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setServices(data.services || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load language services", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-sky-500" />
            Language &amp; translation services
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (services) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!services && !mutation.isPending ? "Find services" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && services && (
        <CardContent>
          {services.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your city's human services department for interpreter referrals and ESL classes.</p>
          ) : (
            <div className="space-y-3">
              {services.map((svc, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{svc.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[svc.type]}`}>{svc.type.replace(/-/g, " ")}</Badge>
                  </div>
                  {svc.languages.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {svc.languages.map((lang, li) => <span key={li} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{lang}</span>)}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">{svc.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={svc.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5" : "text-muted-foreground flex items-center gap-0.5"}>
                      <DollarSign className="h-3 w-3" />{svc.cost}
                    </span>
                    {svc.inPerson && <span className="flex items-center gap-0.5 text-muted-foreground"><CheckCircle2 className="h-3 w-3 text-green-500" />In-person</span>}
                    {svc.phone && <span className="flex items-center gap-0.5 text-muted-foreground"><CheckCircle2 className="h-3 w-3 text-green-500" />By phone</span>}
                    {svc.virtual && <span className="flex items-center gap-0.5 text-muted-foreground"><CheckCircle2 className="h-3 w-3 text-green-500" />Virtual</span>}
                  </div>
                  {svc.schedule && <p className="text-xs text-muted-foreground">{svc.schedule}</p>}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {svc.contactPhone && <a href={`tel:${svc.contactPhone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{svc.contactPhone}</a>}
                    {svc.url && <a href={svc.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < services.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your city's human services or immigrant services office for verified providers.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, PawPrint, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface ServiceAnimalInfo {
  topic: string
  type: "ada-service-animal" | "esa-vs-service" | "housing-esa" | "airline-esa-rules" | "public-access-rights" | "business-rules" | "psychiatric-service" | "miniature-horses" | "documentation-rules" | "complaint-process"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicServiceAnimalsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "ada-service-animal": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "esa-vs-service": "border-[#B31942] text-[#B31942]",
  "housing-esa": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "airline-esa-rules": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "public-access-rights": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "business-rules": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "psychiatric-service": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "miniature-horses": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "documentation-rules": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "complaint-process": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicServiceAnimals({ location, language = "en" }: CivicServiceAnimalsProps) {
  const [data, setData] = useState<{ info: ServiceAnimalInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/service-animals", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load service animal info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <PawPrint className="h-5 w-5 text-amber-700" />
            Service animals &amp; ESAs — ADA rights, housing &amp; public access
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Know your rights" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Service animal &amp; ESA rights in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.action}</span></p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. ADA service animals: only dogs (and miniature horses) qualify; must be trained to perform a specific task related to a disability. Public access: businesses may only ask 2 questions — (1) Is it a service animal required because of a disability? (2) What task is it trained to perform? They CANNOT ask for documentation or require the animal to wear a vest. ESA (Emotional Support Animals): NOT covered by ADA public access rights; covered under Fair Housing Act for housing (landlord must provide reasonable accommodation); as of 2021, airlines may ban ESAs. Documentation: no federal registry exists — online "certification" sites are scams. ADA hotline: 1-800-514-0301.</p>
        </CardContent>
      )}
    </Card>
  )
}

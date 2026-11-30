import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Copyright, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CopyrightInfo {
  topic: string
  type: "what-is-copyright" | "fair-use" | "dmca-takedown" | "public-domain" | "creative-commons" | "registration" | "copyright-for-creators" | "copyright-infringement" | "moral-rights" | "ai-and-copyright"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicCopyrightBasicsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "what-is-copyright": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "fair-use": "border-[#B31942] text-[#B31942]",
  "dmca-takedown": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "public-domain": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "creative-commons": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "registration": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "copyright-for-creators": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "copyright-infringement": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "moral-rights": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "ai-and-copyright": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicCopyrightBasics({ location, language = "en" }: CivicCopyrightBasicsProps) {
  const [data, setData] = useState<{ info: CopyrightInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/copyright-basics", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load copyright info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Copyright className="h-5 w-5 text-amber-600" />
            Copyright basics — fair use, DMCA, public domain &amp; creator rights
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Learn copyright law" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Copyright law explained</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">Note:</span> {item.stateRule}</p>}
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
          <p className="text-xs text-muted-foreground">AI-generated. Copyright is automatic the moment you create an original work and fix it in a tangible form — no registration required. Registration: $65 online at copyright.gov — required before you can sue for infringement; enables statutory damages ($750-$150,000/work). Fair use: 4-factor test — purpose (commercial/educational?), nature of work, amount used, market impact. No bright-line rule — context matters. DMCA: protects platforms (Section 230); counter-notice process allows creators to fight wrongful takedowns. Public domain: works published before 1928 are public domain; US government works are always public domain. AI-generated works: as of 2024, the Copyright Office will not register works created entirely by AI without human authorship. U.S. Copyright Office: copyright.gov.</p>
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Scale, Sparkles, ExternalLink, PhoneCall, CheckCircle2, AlertTriangle, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface BankruptcyChapter {
  chapter: "Chapter 7" | "Chapter 13" | "Chapter 11" | "Chapter 12"
  nickname: string
  description: string
  whoItHelps: string
  fillingFee: string
  timeframe: string
  whatItDoes: string
  pros: string[]
  cons: string[]
  url?: string
}

interface BankruptcyResource {
  name: string
  type: "legal-aid" | "free-counseling" | "court-filing" | "exemption-guide" | "trustee-locator" | "credit-counseling" | "rebuild-credit"
  description: string
  cost: string
  phone?: string
  url?: string
}

interface CivicBankruptcyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "legal-aid": "border-[#B31942] text-[#B31942]",
  "free-counseling": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "court-filing": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "exemption-guide": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "trustee-locator": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "credit-counseling": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "rebuild-credit": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicBankruptcy({ location, language = "en" }: CivicBankruptcyProps) {
  const [data, setData] = useState<{ chapters: BankruptcyChapter[], resources: BankruptcyResource[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/bankruptcy", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load bankruptcy info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-foreground" />
            Bankruptcy — chapters, exemptions &amp; fresh start
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore options" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.chapters.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Bankruptcy chapters explained</p>
              <div className="space-y-1.5">
                {data.chapters.map((c, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{c.chapter} — {c.nickname}</p>
                      <div className="flex gap-1">
                        <span className="text-xs text-muted-foreground flex items-center gap-0.5"><DollarSign className="h-3 w-3" />{c.fillingFee}</span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{c.description}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Best for:</span> {c.whoItHelps}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">What it does:</span> {c.whatItDoes}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-0.5"><Clock className="h-3 w-3" />Timeline: {c.timeframe}</p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {c.pros.map((pro, j) => <span key={j} className="text-green-600 dark:text-green-400 flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3" />{pro}</span>)}
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      {c.cons.map((con, j) => <span key={j} className="text-muted-foreground flex items-center gap-0.5"><AlertTriangle className="h-3 w-3 text-amber-500" />{con}</span>)}
                    </div>
                    {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-[#B31942] hover:underline text-xs font-medium"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.resources.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free bankruptcy help in {location}</p>
              <div className="space-y-1.5">
                {data.resources.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.name}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Filing bankruptcy triggers an automatic stay stopping all collection. Free pre-filing credit counseling is required. Find your federal bankruptcy court at uscourts.gov/court-locator. {location} state exemptions protect some assets.</p>
        </CardContent>
      )}
    </Card>
  )
}

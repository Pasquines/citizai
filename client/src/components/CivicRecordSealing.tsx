import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Lock, Sparkles, ExternalLink, PhoneCall, CheckCircle2, FileText } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SealingInfo {
  topic: string
  type: "sealing-vs-expungement" | "eligible-offenses" | "waiting-period" | "how-to-file" | "automatic-sealing" | "juvenile-records" | "arrest-records" | "civil-effect" | "fbi-records" | "clean-slate-laws"
  description: string
  stateRule?: string
  howToAccess: string
  cost: string
  url?: string
  phone?: string
}

interface CivicRecordSealingProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "sealing-vs-expungement": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "eligible-offenses": "border-[#B31942] text-[#B31942]",
  "waiting-period": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "how-to-file": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "automatic-sealing": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "juvenile-records": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "arrest-records": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "civil-effect": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "fbi-records": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "clean-slate-laws": "border-rose-500 text-rose-700 dark:border-rose-400 dark:text-rose-400",
}

export default function CivicRecordSealing({ location, language = "en" }: CivicRecordSealingProps) {
  const [data, setData] = useState<{ info: SealingInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/record-sealing", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load record sealing info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-green-600" />
            Record sealing &amp; clean slate — clear your criminal record
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Check eligibility" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.info.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Record sealing &amp; clean slate in {location}</p>
              <div className="space-y-1.5">
                {data.info.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{item.topic}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[item.type]}`}>{item.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                    {item.stateRule && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {item.stateRule}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground">{item.howToAccess}</span></p>
                    <p className={`text-xs font-medium ${item.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{item.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {item.phone && <a href={`tel:${item.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{item.phone}</a>}
                      {item.url && <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply / learn</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted_foreground">AI-generated. RecordClear.org. Clean Slate Initiative: cleanslateinitiative.org. Collateral Consequences Resource Center: ccresourcecenter.org. Sealing hides the record from most employers; expungement legally destroys it. Even sealed records may appear on FBI background checks and can be seen by law enforcement. Many states now have automatic "Clean Slate" laws — you may qualify without filing anything.</p>
        </CardContent>
      )}
    </Card>
  )
}

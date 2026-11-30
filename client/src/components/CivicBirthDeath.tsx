import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, FileText, Sparkles, ExternalLink, PhoneCall, CheckCircle2, DollarSign, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface VitalRecord {
  recordType: "birth-certificate" | "death-certificate" | "marriage-license" | "divorce-record" | "name-change"
  description: string
  whoCanRequest: string
  fee: string
  processingTime: string
  documentsNeeded: string[]
  orderOptions: string[]
  onlineUrl?: string
  officePhone?: string
  officeAddress?: string
}

interface CivicBirthDeathProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "birth-certificate": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "death-certificate": "border-[#B31942] text-[#B31942]",
  "marriage-license": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "divorce-record": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "name-change": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
}

export default function CivicBirthDeath({ location, language = "en" }: CivicBirthDeathProps) {
  const [records, setRecords] = useState<VitalRecord[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/vital-records", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setRecords(data.records || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load vital records information", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-foreground" />
            Vital records &amp; certificates
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (records) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!records && !mutation.isPending ? "How to get records" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && records && (
        <CardContent>
          {records.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your state vital records office or visit vitalchek.com to order official certificates.</p>
          ) : (
            <div className="space-y-3">
              {records.map((r, i) => (
                <div key={i} className="space-y-0.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.recordType.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.recordType]}`}>{r.recordType.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  <p className="text-xs"><span className="font-medium">Who can request:</span> <span className="text-muted-foreground">{r.whoCanRequest}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="text-muted-foreground flex items-center gap-0.5"><DollarSign className="h-3 w-3" />Fee: {r.fee}</span>
                    <span className="text-muted-foreground flex items-center gap-0.5"><Clock className="h-3 w-3" />{r.processingTime}</span>
                  </div>
                  {r.documentsNeeded.length > 0 && (
                    <div>
                      <p className="text-xs font-medium">Documents needed:</p>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {r.documentsNeeded.map((doc, di) => (
                          <span key={di} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{doc}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {r.orderOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.orderOptions.map((opt, oi) => (
                        <p key={oi} className="text-xs flex items-center gap-0.5 text-muted-foreground"><CheckCircle2 className="h-3 w-3 text-green-500" />{opt}</p>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.officePhone && <a href={`tel:${r.officePhone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.officePhone}</a>}
                    {r.onlineUrl && <a href={r.onlineUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Order online</a>}
                  </div>
                  {i < records.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your county clerk or state health department for official vital records.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Home, Sparkles, ExternalLink, PhoneCall, DollarSign, Clock, AlertTriangle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface RentProgram {
  name: string
  type: "emergency-rent" | "eviction-prevention" | "security-deposit" | "voucher" | "mediation" | "legal-aid" | "utility-shutoff"
  description: string
  maxAssistance?: string
  eligibility: string
  processingTime?: string
  applicationStatus: "open" | "waitlist" | "closed" | "rolling"
  phone?: string
  url?: string
  address?: string
}

interface CivicRentAssistanceProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "emergency-rent": "border-[#B31942] text-[#B31942]",
  "eviction-prevention": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "security-deposit": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  voucher: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  mediation: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "legal-aid": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "utility-shutoff": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  open: { label: "Open", color: "text-green-600 dark:text-green-400" },
  waitlist: { label: "Waitlist", color: "text-amber-600 dark:text-amber-400" },
  closed: { label: "Closed", color: "text-muted-foreground" },
  rolling: { label: "Rolling", color: "text-foreground dark:text-blue-400" },
}

export default function CivicRentAssistance({ location, language = "en" }: CivicRentAssistanceProps) {
  const [programs, setPrograms] = useState<RentProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/rent-assistance", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load rent assistance info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-amber-500" />
            Rent &amp; eviction assistance
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (programs) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Find help" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && programs && (
        <CardContent>
          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-md p-2 mb-3 text-xs">
            <p className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />Facing eviction?</p>
            <p className="text-muted-foreground">Call 211 immediately. Many programs require you to apply before your court date.</p>
          </div>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Call 211 or contact your local housing authority for emergency rent assistance programs.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <div className="flex gap-1 flex-wrap shrink-0 items-center">
                      <span className={`text-xs font-medium ${STATUS_LABELS[p.applicationStatus].color}`}>
                        {STATUS_LABELS[p.applicationStatus].label}
                      </span>
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  {p.maxAssistance && (
                    <p className="text-xs font-medium text-green-600 dark:text-green-400 flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />Up to {p.maxAssistance}
                    </p>
                  )}
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  {p.processingTime && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />Processing: {p.processingTime}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Apply</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Program availability and funding change frequently. Verify current status before applying.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

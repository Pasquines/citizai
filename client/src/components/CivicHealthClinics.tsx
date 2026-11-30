import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, HeartPulse, Sparkles, ExternalLink, PhoneCall, MapPin, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HealthClinic {
  name: string
  type: "community-health" | "free-clinic" | "mental-health" | "dental" | "vision" | "urgent-care" | "womens-health"
  description: string
  accepts: string[]
  address: string
  hours: string
  phone?: string
  url?: string
  slidingScale: boolean
}

interface CivicHealthClinicsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "community-health": "border-[#B31942] text-[#B31942]",
  "free-clinic": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "mental-health": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  dental: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  vision: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "urgent-care": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "womens-health": "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
}

export default function CivicHealthClinics({ location, language = "en" }: CivicHealthClinicsProps) {
  const [clinics, setClinics] = useState<HealthClinic[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/health-clinics", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setClinics(data.clinics || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load clinic info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-[#B31942]" />
            Community health clinics
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (clinics) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!clinics && !mutation.isPending ? "Find clinics" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && clinics && (
        <CardContent>
          {clinics.length === 0 ? (
            <p className="text-sm text-muted-foreground">Find community health centers at findahealthcenter.hrsa.gov or call 1-800-662-4357.</p>
          ) : (
            <div className="space-y-3">
              {clinics.map((c, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{c.name}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[c.type]}`}>{c.type.replace(/-/g, " ")}</Badge>
                      {c.slidingScale && <Badge variant="secondary" className="text-xs text-green-700 dark:text-green-400">Sliding scale</Badge>}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{c.description}</p>
                  <p className="text-xs"><span className="font-medium">Accepts:</span> <span className="text-muted-foreground">{c.accepts.join(", ")}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" />{c.address}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3 shrink-0" />{c.hours}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{c.phone}</a>}
                    {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                  </div>
                  {i < clinics.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify hours and accepted insurance before visiting.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

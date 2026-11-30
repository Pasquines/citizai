import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Eye, Sparkles, ExternalLink, PhoneCall, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface WorkplacePrivacyInfo {
  topic: string
  type: "computer-monitoring" | "email-privacy" | "camera-surveillance" | "drug-testing" | "biometric-data" | "gps-tracking" | "social-media-monitoring" | "medical-info" | "remote-work-monitoring" | "state-privacy-law"
  description: string
  stateRule?: string
  action: string
  url?: string
  phone?: string
}

interface CivicWorkplacePrivacyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "computer-monitoring": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "email-privacy": "border-[#B31942] text-[#B31942]",
  "camera-surveillance": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "drug-testing": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "biometric-data": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "gps-tracking": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "social-media-monitoring": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "medical-info": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "remote-work-monitoring": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  "state-privacy-law": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicWorkplacePrivacy({ location, language = "en" }: CivicWorkplacePrivacyProps) {
  const [data, setData] = useState<{ info: WorkplacePrivacyInfo[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/workplace-privacy", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load workplace privacy info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-foreground" />
            Workplace privacy — monitoring, surveillance &amp; employee rights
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
              <p className="text-xs font-semibold mb-1">Workplace privacy rights in {location}</p>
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
          <p className="text-xs text-muted-foreground">AI-generated. ECPA (Electronic Communications Privacy Act): employers can monitor work email and internet on company systems — no reasonable expectation of privacy on company devices/networks. Personal devices: employers generally cannot monitor your personal phone or email, even on company WiFi. Cameras: legal in most workplaces — illegal in bathrooms, locker rooms, changing areas. Drug testing: federal employees and safety-sensitive positions can be tested; private employers vary by state (CA restricts pre-employment marijuana testing). Biometrics (BIPA — IL): Illinois BIPA requires written consent before collecting fingerprints, face scans — private right of action; TX and WA have similar laws. GPS tracking on company vehicles: generally legal; on personal vehicles — state law varies. Remote work monitoring: keyloggers, screen capture, activity tracking — must be disclosed in many states (CT, NY require disclosure). Medical information: ADA prohibits employer from requiring or sharing medical info except for accommodation requests.</p>
        </CardContent>
      )}
    </Card>
  )
}

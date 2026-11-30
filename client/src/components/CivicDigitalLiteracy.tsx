import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Monitor, Sparkles, ExternalLink, PhoneCall, DollarSign, CheckCircle2, Wifi } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface DigitalProgram {
  name: string
  type: "internet-access" | "device" | "training" | "senior-tech" | "youth-coding" | "telehealth" | "online-safety" | "hotspot"
  description: string
  eligibility: string
  cost: string
  whatProvided: string[]
  phone?: string
  url?: string
  applyUrl?: string
  inPerson: boolean
  online: boolean
}

interface CivicDigitalLiteracyProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "internet-access": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  device: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  training: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "senior-tech": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "youth-coding": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  telehealth: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "online-safety": "border-[#B31942] text-[#B31942]",
  hotspot: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicDigitalLiteracy({ location, language = "en" }: CivicDigitalLiteracyProps) {
  const [programs, setPrograms] = useState<DigitalProgram[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/digital-literacy", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPrograms(data.programs || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load digital literacy programs", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Monitor className="h-5 w-5 text-sky-500" />
            Digital access &amp; tech help
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (programs) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!programs && !mutation.isPending ? "Find resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && programs && (
        <CardContent>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your public library for free internet access, computer use, and digital skills classes.</p>
          ) : (
            <div className="space-y-3">
              {programs.map((p, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{p.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                  <p className="text-xs"><span className="font-medium">Who qualifies:</span> <span className="text-muted-foreground">{p.eligibility}</span></p>
                  {p.whatProvided.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {p.whatProvided.map((w, wi) => (
                        <span key={wi} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <CheckCircle2 className="h-2.5 w-2.5 text-green-500" />{w}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={p.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium flex items-center gap-0.5" : "text-muted-foreground flex items-center gap-0.5"}>
                      <DollarSign className="h-3 w-3" />{p.cost}
                    </span>
                    {p.inPerson && <span className="text-muted-foreground flex items-center gap-0.5"><CheckCircle2 className="h-3 w-3 text-green-500" />In-person</span>}
                    {p.online && <span className="text-muted-foreground flex items-center gap-0.5"><Wifi className="h-3 w-3 text-green-500" />Online</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{p.phone}</a>}
                    {p.applyUrl && <a href={p.applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Apply</a>}
                    {p.url && !p.applyUrl && <a href={p.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < programs.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Visit the FCC's Affordable Connectivity Program at fcc.gov/acp for subsidized internet help.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

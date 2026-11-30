import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Heart, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Shield } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LGBTQRight {
  right: string
  type: "employment" | "housing" | "healthcare" | "name-gender-change" | "marriage-family" | "conversion-therapy" | "anti-discrimination" | "hate-crime" | "youth-protection" | "local-resource"
  description: string
  stateProtection?: string
  howToExercise: string
  cost: string
  url?: string
  phone?: string
}

interface CivicLGBTQRightsProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  employment: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  housing: "border-[#B31942] text-[#B31942]",
  healthcare: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "name-gender-change": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "marriage-family": "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  "conversion-therapy": "border-red-500 text-red-700 dark:border-red-400 dark:text-red-400",
  "anti-discrimination": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "hate-crime": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "youth-protection": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "local-resource": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
}

export default function CivicLGBTQRights({ location, language = "en" }: CivicLGBTQRightsProps) {
  const [data, setData] = useState<{ rights: LGBTQRight[] } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/lgbtq-rights", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load LGBTQ+ rights info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-pink-500" />
            LGBTQ+ rights — employment, housing, healthcare &amp; more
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
          {data.rights.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">LGBTQ+ rights in {location}</p>
              <div className="space-y-1.5">
                {data.rights.map((r, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-start gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{r.right}</p>
                      <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.description}</p>
                    {r.stateProtection && <p className="text-xs text-muted-foreground"><span className="font-medium">{location}:</span> {r.stateProtection}</p>}
                    <p className="text-xs flex items-start gap-1"><CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" /><span className="text-muted-foreground"><span className="font-medium">How to act:</span> {r.howToExercise}</span></p>
                    <p className={`text-xs font-medium ${r.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{r.cost}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                      {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Learn / get help</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Lambda Legal: lambdalegal.org. ACLU LGBTQ Rights: aclu.org/lgbtq-rights. Trevor Project (crisis): TheTrevorProject.org or 1-866-488-7386. Trans Lifeline: 1-877-565-8860. GLSEN (schools): glsen.org. Bostock v. Clayton County (2020) established federal employment protections. Laws vary significantly by state.</p>
        </CardContent>
      )}
    </Card>
  )
}

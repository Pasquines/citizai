import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Hammer, Sparkles, ExternalLink, Clock, DollarSign } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PermitType {
  name: string
  type: "building" | "electrical" | "plumbing" | "demolition" | "sign" | "business" | "event"
  description: string
  whenNeeded: string
  avgCost: string
  avgTimeline: string
  requiredDocs: string[]
  applyUrl?: string
  phone?: string
}

interface CivicPermitTrackerProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  building: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  electrical: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  plumbing: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  demolition: "border-[#B31942] text-[#B31942]",
  sign: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  business: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  event: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
}

export default function CivicPermitTracker({ location, language = "en" }: CivicPermitTrackerProps) {
  const [permits, setPermits] = useState<PermitType[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [openPermit, setOpenPermit] = useState<string | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/permits", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setPermits(data.permits || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load permit info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Hammer className="h-5 w-5 text-amber-500" />
            Building permits guide
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (permits) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!permits && !mutation.isPending ? "Get permit info" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && permits && (
        <CardContent>
          <div className="space-y-2">
            {permits.map((p, i) => (
              <div key={i} className="border rounded-md">
                <button
                  onClick={() => setOpenPermit(openPermit === p.name ? null : p.name)}
                  className="w-full flex items-center gap-2 p-2.5 text-left hover-elevate rounded-md"
                >
                  <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[p.type]}`}>{p.type}</Badge>
                  <span className="text-sm font-medium flex-1">{p.name}</span>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                    <Clock className="h-3 w-3" />{p.avgTimeline}
                  </div>
                </button>
                {openPermit === p.name && (
                  <div className="px-3 pb-3 pt-1 border-t bg-muted/20 rounded-b-md space-y-1.5">
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                    <p className="text-xs"><span className="font-medium">When needed:</span> <span className="text-muted-foreground">{p.whenNeeded}</span></p>
                    <p className="text-xs flex items-center gap-1">
                      <DollarSign className="h-3 w-3 text-green-500 shrink-0" />
                      <span className="font-medium">Typical cost:</span> <span className="text-muted-foreground">{p.avgCost}</span>
                    </p>
                    {p.requiredDocs.length > 0 && (
                      <div>
                        <p className="text-xs font-medium mb-0.5">Required documents:</p>
                        <ul className="space-y-0.5">
                          {p.requiredDocs.map((doc, di) => (
                            <li key={di} className="text-xs text-muted-foreground flex items-start gap-1">
                              <span className="shrink-0 text-amber-500">·</span>{doc}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 text-xs pt-0.5">
                      {p.phone && (
                        <span className="text-muted-foreground">{p.phone}</span>
                      )}
                      {p.applyUrl && (
                        <a href={p.applyUrl} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                          <ExternalLink className="h-3 w-3" />Apply online
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your local building department for official requirements.</p>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

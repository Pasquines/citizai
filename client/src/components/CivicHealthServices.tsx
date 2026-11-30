import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Heart, Sparkles, PhoneCall, ExternalLink, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface HealthService {
  name: string
  type: "clinic" | "hospital" | "mental-health" | "insurance" | "vaccination" | "food-assistance"
  free: boolean
  description: string
  address?: string
  phone?: string
  website?: string
}

interface CivicHealthServicesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  clinic: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  hospital: "border-[#B31942] text-[#B31942]",
  "mental-health": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  insurance: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  vaccination: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "food-assistance": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
}

export default function CivicHealthServices({ location, language = "en" }: CivicHealthServicesProps) {
  const [services, setServices] = useState<HealthService[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/health-services", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setServices(data.services || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load health services", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-[#B31942]" />
            Public health services
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (services) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!services && !mutation.isPending ? "Find services" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && services && (
        <CardContent>
          {services.length === 0 ? (
            <p className="text-sm text-muted-foreground">No services found. Visit healthcare.gov or your local health department.</p>
          ) : (
            <div className="space-y-3">
              {services.map((s, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{s.name}</p>
                    <div className="flex gap-1 shrink-0">
                      <Badge variant="outline" className={`text-xs ${TYPE_COLORS[s.type] ?? ""}`}>{s.type.replace(/-/g, " ")}</Badge>
                      {s.free && <Badge variant="secondary" className="text-xs text-green-700 dark:text-green-400">Free</Badge>}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{s.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {s.address && (
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0" />{s.address}
                      </span>
                    )}
                    {s.phone && (
                      <a href={`tel:${s.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <PhoneCall className="h-3 w-3" />{s.phone}
                      </a>
                    )}
                    {s.website && (
                      <a href={s.website} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Website
                      </a>
                    )}
                  </div>
                  {i < services.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Verify availability and hours before visiting.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

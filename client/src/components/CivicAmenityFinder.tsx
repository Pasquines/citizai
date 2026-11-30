import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, MapPin, Sparkles, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CivicAmenity {
  name: string
  type: string
  address: string
  phone?: string
  website?: string
  note: string
}

interface CivicAmenityFinderProps {
  location: string
  language?: string
}

export default function CivicAmenityFinder({ location, language = "en" }: CivicAmenityFinderProps) {
  const [amenities, setAmenities] = useState<CivicAmenity[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/local-amenities", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setAmenities(data.amenities || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load local amenities", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-green-600 dark:text-green-400" />
            Key local civic offices
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (amenities) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!amenities && !mutation.isPending ? "Find offices" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && amenities && (
        <CardContent>
          {amenities.length === 0 ? (
            <p className="text-sm text-muted-foreground">No office data available.</p>
          ) : (
            <div className="space-y-3">
              {amenities.map((a, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{a.name}</p>
                    <Badge variant="outline" className="text-xs shrink-0">{a.type}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0" />{a.address}
                  </p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {a.phone && <span className="text-muted-foreground">{a.phone}</span>}
                    {a.website && (
                      <a href={a.website} target="_blank" rel="noopener noreferrer"
                        className="text-foreground dark:text-blue-400 flex items-center gap-1 hover:underline">
                        <ExternalLink className="h-3 w-3" />Website
                      </a>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{a.note}</p>
                  {i < amenities.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">Verify hours and contact info before visiting.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

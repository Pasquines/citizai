import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Users, Sparkles, Phone, Globe, Mail } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface RepContact {
  name: string
  title: string
  phone?: string
  website?: string
  email?: string
  district?: string
  party?: string
}

interface CivicRepresentativeCardProps {
  location: string
  language?: string
}

export default function CivicRepresentativeCard({ location, language = "en" }: CivicRepresentativeCardProps) {
  const [reps, setReps] = useState<RepContact[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/rep-contacts", { location, language })
      return res.json()
    },
    onSuccess: (data) => {
      setReps(data.reps || [])
      setExpanded(true)
    },
    onError: () => toast({ title: "Could not load representatives", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-foreground" />
            Quick contact — my reps
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (reps) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!reps && !mutation.isPending ? "Load contacts" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && reps && (
        <CardContent>
          {reps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No contact info found for this location.</p>
          ) : (
            <div className="space-y-3">
              {reps.map((rep, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{rep.name}</p>
                      <p className="text-xs text-muted-foreground">{rep.title}{rep.district ? ` — ${rep.district}` : ""}</p>
                    </div>
                    {rep.party && (
                      <Badge variant="outline" className="text-xs shrink-0">{rep.party}</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {rep.phone && (
                      <a href={`tel:${rep.phone}`} className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline">
                        <Phone className="h-3 w-3" />{rep.phone}
                      </a>
                    )}
                    {rep.website && (
                      <a href={rep.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline">
                        <Globe className="h-3 w-3" />Website
                      </a>
                    )}
                    {rep.email && (
                      <a href={`mailto:${rep.email}`} className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline">
                        <Mail className="h-3 w-3" />{rep.email}
                      </a>
                    )}
                  </div>
                  {i < reps.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

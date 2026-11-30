import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BookOpen, Sparkles, ExternalLink, MapPin, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LibraryBranch {
  name: string
  address: string
  hours: string
  services: string[]
  digitalResources: string[]
  upcomingProgram?: string
  cardUrl?: string
  url?: string
}

interface CivicLibraryServicesProps {
  location: string
  language?: string
}

export default function CivicLibraryServices({ location, language = "en" }: CivicLibraryServicesProps) {
  const [branches, setBranches] = useState<LibraryBranch[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/library", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setBranches(data.branches || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load library info", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-purple-500" />
            Public library services
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={mutation.isPending}
            onClick={() => {
              if (branches) { setExpanded(v => !v); return }
              mutation.mutate()
            }}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!branches && !mutation.isPending ? "Find library" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>

      {expanded && branches && (
        <CardContent>
          {branches.length === 0 ? (
            <p className="text-sm text-muted-foreground">Visit your city's library website to find branches and services.</p>
          ) : (
            <div className="space-y-3">
              {branches.map((b, i) => (
                <div key={i} className="space-y-1.5">
                  <p className="text-sm font-medium">{b.name}</p>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" />{b.address}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3 shrink-0" />{b.hours}</span>
                  </div>
                  {b.services.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {b.services.map((s, si) => (
                        <span key={si} className="text-xs bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded">{s}</span>
                      ))}
                    </div>
                  )}
                  {b.digitalResources.length > 0 && (
                    <div>
                      <p className="text-xs font-medium mb-0.5">Free digital resources:</p>
                      <p className="text-xs text-muted-foreground">{b.digitalResources.join(" · ")}</p>
                    </div>
                  )}
                  {b.upcomingProgram && (
                    <p className="text-xs text-green-600 dark:text-green-400"><span className="font-medium">Upcoming:</span> {b.upcomingProgram}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-xs">
                    {b.cardUrl && (
                      <a href={b.cardUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Get a library card
                      </a>
                    )}
                    {b.url && (
                      <a href={b.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                        <ExternalLink className="h-3 w-3" />Library website
                      </a>
                    )}
                  </div>
                  {i < branches.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Check the library website for current hours and programs.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

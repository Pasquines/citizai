import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BookOpen, Sparkles, ExternalLink, PhoneCall, Clock, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LibraryBranch {
  name: string
  address: string
  phone: string
  hours: string
  url?: string
  digitalCardUrl?: string
  specialServices: string[]
}

interface LibraryService {
  name: string
  type: "digital" | "job-help" | "e-books" | "streaming" | "language" | "genealogy" | "3d-printing" | "notary" | "tax-prep" | "community-room"
  description: string
  free: boolean
  requiresCard: boolean
  url?: string
}

interface LibraryResourcesData {
  systemName: string
  cardSignupUrl?: string
  digitalLibraryUrl?: string
  eventCalendarUrl?: string
  branches: LibraryBranch[]
  services: LibraryService[]
}

interface CivicLibraryResourcesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  digital: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "job-help": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "e-books": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  streaming: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  language: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  genealogy: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "3d-printing": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  notary: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "tax-prep": "border-[#B31942] text-[#B31942]",
  "community-room": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicLibraryResources({ location, language = "en" }: CivicLibraryResourcesProps) {
  const [data, setData] = useState<LibraryResourcesData | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/library-resources", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load library resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-indigo-500" />
            Public library resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "View library" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm font-medium">{data.systemName}</p>
            <div className="flex gap-2 flex-wrap text-xs">
              {data.cardSignupUrl && <a href={data.cardSignupUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[#B31942] hover:underline font-medium"><ExternalLink className="h-3 w-3" />Get library card</a>}
              {data.digitalLibraryUrl && <a href={data.digitalLibraryUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Digital library</a>}
              {data.eventCalendarUrl && <a href={data.eventCalendarUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Events</a>}
            </div>
          </div>

          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free services with library card</p>
              <div className="space-y-1.5">
                {data.services.map((svc, i) => (
                  <div key={i} className="flex items-start gap-2 flex-wrap">
                    <div className="flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs font-medium">{svc.name}</p>
                        {svc.free && <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0" />}
                        <Badge variant="outline" className={`text-xs ${TYPE_COLORS[svc.type]}`}>{svc.type.replace(/-/g, " ")}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{svc.description}</p>
                    </div>
                    {svc.url && <a href={svc.url} target="_blank" rel="noopener noreferrer" className="text-xs text-foreground dark:text-blue-400 hover:underline flex items-center gap-0.5 shrink-0"><ExternalLink className="h-3 w-3" />Access</a>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.branches.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Branch locations</p>
              <div className="space-y-1.5">
                {data.branches.slice(0, 3).map((b, i) => (
                  <div key={i} className="text-xs">
                    <p className="font-medium">{b.name}</p>
                    <p className="text-muted-foreground">{b.address}</p>
                    <div className="flex flex-wrap gap-3 mt-0.5">
                      <span className="flex items-center gap-1 text-muted-foreground"><Clock className="h-3 w-3" />{b.hours}</span>
                      <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{b.phone}</a>
                    </div>
                    {b.specialServices.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        {b.specialServices.map((s, si) => <span key={si} className="bg-muted text-muted-foreground px-1.5 py-0.5 rounded text-xs">{s}</span>)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Visit your local library's website for current hours and services.</p>
        </CardContent>
      )}
    </Card>
  )
}

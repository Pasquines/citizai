import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, BookOpen, Sparkles, ExternalLink, PhoneCall, CheckCircle2, Clock, MapPin } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LibraryService {
  name: string
  type: "digital-library" | "job-help" | "computer-access" | "ebooks" | "notary" | "test-prep" | "language-learning" | "3d-printing" | "homebound-delivery" | "museum-passes" | "research" | "children"
  description: string
  cost: string
  requiresCard: boolean
  url?: string
}

interface LibraryBranch {
  name: string
  hours: string
  phone?: string
  address?: string
  url?: string
}

interface CivicPublicLibraryProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  "digital-library": "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "job-help": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "computer-access": "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  ebooks: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  notary: "border-[#B31942] text-[#B31942]",
  "test-prep": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "language-learning": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  "3d-printing": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  "homebound-delivery": "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "museum-passes": "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
  research: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  children: "border-yellow-500 text-yellow-700 dark:border-yellow-400 dark:text-yellow-400",
}

export default function CivicPublicLibrary({ location, language = "en" }: CivicPublicLibraryProps) {
  const [data, setData] = useState<{ services: LibraryService[], branches: LibraryBranch[], cardUrl?: string } | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/public-library", { location, language })
      return res.json()
    },
    onSuccess: (d) => { setData(d); setExpanded(true) },
    onError: () => toast({ title: "Could not load library information", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-foreground" />
            Public library services
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (data) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!data && !mutation.isPending ? "Explore library" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && data && (
        <CardContent className="space-y-3">
          {data.cardUrl && (
            <a href={data.cardUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#B31942] hover:underline">
              <ExternalLink className="h-3.5 w-3.5" />Get a free library card
            </a>
          )}

          {data.branches.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Branches in {location}</p>
              <div className="space-y-1">
                {data.branches.map((b, i) => (
                  <div key={i} className="text-xs">
                    <p className="font-medium">{b.name}</p>
                    <div className="flex flex-wrap gap-3 text-muted-foreground">
                      <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" />{b.hours}</span>
                      {b.address && <span className="flex items-center gap-0.5"><MapPin className="h-3 w-3" />{b.address}</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {b.phone && <a href={`tel:${b.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{b.phone}</a>}
                      {b.url && <a href={b.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.services.length > 0 && (
            <div>
              <p className="text-xs font-semibold mb-1">Free &amp; low-cost services</p>
              <div className="space-y-1.5">
                {data.services.map((svc, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-medium flex-1">{svc.name}</p>
                      <div className="flex gap-1">
                        {svc.requiresCard && <Badge variant="outline" className="text-xs border-muted-foreground text-muted-foreground">Card required</Badge>}
                        <Badge variant="outline" className={`text-xs ${TYPE_COLORS[svc.type]}`}>{svc.type.replace(/-/g, " ")}</Badge>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{svc.description}</p>
                    <p className={`text-xs font-medium ${svc.cost === "Free" ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>{svc.cost}</p>
                    {svc.url && <a href={svc.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Access online</a>}
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">AI-generated. Library cards are free to all residents — contact your branch for hours and current programs.</p>
        </CardContent>
      )}
    </Card>
  )
}

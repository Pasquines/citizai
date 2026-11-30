import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, GraduationCap, Sparkles, ExternalLink, PhoneCall, CalendarDays } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface SchoolResource {
  name: string
  type: "enrollment" | "special-ed" | "free-lunch" | "after-school" | "tutoring" | "school-supply" | "transportation" | "parent-advocacy" | "gifted" | "transfer"
  description: string
  eligibility: string
  deadline?: string
  phone?: string
  url?: string
  cost: string
}

interface CivicSchoolResourcesProps {
  location: string
  language?: string
}

const TYPE_COLORS: Record<string, string> = {
  enrollment: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  "special-ed": "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  "free-lunch": "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  "after-school": "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  tutoring: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  "school-supply": "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  transportation: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  "parent-advocacy": "border-[#B31942] text-[#B31942]",
  gifted: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  transfer: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicSchoolResources({ location, language = "en" }: CivicSchoolResourcesProps) {
  const [resources, setResources] = useState<SchoolResource[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/school-resources", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setResources(data.resources || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load school resources", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-foreground" />
            School &amp; education resources
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (resources) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!resources && !mutation.isPending ? "Find resources" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && resources && (
        <CardContent>
          {resources.length === 0 ? (
            <p className="text-sm text-muted-foreground">Contact your local school district's main office for enrollment, special education, and support services.</p>
          ) : (
            <div className="space-y-3">
              {resources.map((r, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="text-sm font-medium flex-1">{r.name}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 ${TYPE_COLORS[r.type]}`}>{r.type.replace(/-/g, " ")}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                  <p className="text-xs"><span className="font-medium">Eligibility:</span> <span className="text-muted-foreground">{r.eligibility}</span></p>
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className={r.cost === "Free" ? "text-green-600 dark:text-green-400 font-medium" : "text-muted-foreground"}>{r.cost}</span>
                    {r.deadline && <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400"><CalendarDays className="h-3 w-3" />Deadline: {r.deadline}</span>}
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs">
                    {r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{r.phone}</a>}
                    {r.url && <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Learn more</a>}
                  </div>
                  {i < resources.length - 1 && <div className="border-b pt-1" />}
                </div>
              ))}
              <p className="text-xs text-muted-foreground pt-1">AI-generated. Contact your school district directly to verify programs and deadlines.</p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

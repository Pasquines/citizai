import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Building, Sparkles, ExternalLink, PhoneCall, Search, Heart } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface Nonprofit {
  name: string
  focus: "housing" | "food" | "health" | "education" | "environment" | "youth" | "seniors" | "immigrants" | "arts" | "disability" | "veterans" | "advocacy"
  mission: string
  volunteerOpportunities: string[]
  donationsAccepted: boolean
  phone?: string
  url?: string
  address?: string
  ein?: string
}

interface CivicNonprofitDirectoryProps {
  location: string
  language?: string
}

const FOCUS_COLORS: Record<string, string> = {
  housing: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  food: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  health: "border-[#B31942] text-[#B31942]",
  education: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  environment: "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
  youth: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  seniors: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  immigrants: "border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-400",
  arts: "border-pink-500 text-pink-700 dark:border-pink-400 dark:text-pink-400",
  disability: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  veterans: "border-red-700 text-red-700 dark:border-red-400 dark:text-red-400",
  advocacy: "border-indigo-500 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400",
}

export default function CivicNonprofitDirectory({ location, language = "en" }: CivicNonprofitDirectoryProps) {
  const [nonprofits, setNonprofits] = useState<Nonprofit[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [search, setSearch] = useState("")
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/nonprofit-directory", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setNonprofits(data.nonprofits || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load nonprofits", variant: "destructive" }),
  })

  const filtered = nonprofits?.filter(n =>
    !search || n.name.toLowerCase().includes(search.toLowerCase()) || n.focus.includes(search.toLowerCase()) || n.mission.toLowerCase().includes(search.toLowerCase())
  ) ?? []

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Building className="h-5 w-5 text-indigo-500" />
            Local nonprofit directory
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (nonprofits) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!nonprofits && !mutation.isPending ? "Browse orgs" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && nonprofits && (
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search organizations..." value={search} onChange={e => setSearch(e.target.value)} className="pl-7 text-sm h-8" />
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {filtered.map((n, i) => (
              <div key={i} className="space-y-1">
                <div className="flex items-start gap-2 flex-wrap">
                  <p className="text-sm font-medium flex-1">{n.name}</p>
                  <Badge variant="outline" className={`text-xs shrink-0 ${FOCUS_COLORS[n.focus]}`}>{n.focus}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{n.mission}</p>
                {n.volunteerOpportunities.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-teal-600 dark:text-teal-400">Volunteer:</p>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {n.volunteerOpportunities.map((v, vi) => <span key={vi} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{v}</span>)}
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-3 text-xs">
                  {n.donationsAccepted && <span className="flex items-center gap-0.5 text-[#B31942]"><Heart className="h-3 w-3" />Accepts donations</span>}
                  {n.ein && <span className="text-muted-foreground">EIN: {n.ein}</span>}
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
                  {n.phone && <a href={`tel:${n.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><PhoneCall className="h-3 w-3" />{n.phone}</a>}
                  {n.url && <a href={n.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline"><ExternalLink className="h-3 w-3" />Website</a>}
                </div>
                {i < filtered.length - 1 && <div className="border-b pt-1" />}
              </div>
            ))}
            {filtered.length === 0 && <p className="text-xs text-muted-foreground text-center py-2">No results for "{search}"</p>}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Verify organizations at guidestar.org or charity navigator before donating.</p>
        </CardContent>
      )}
    </Card>
  )
}

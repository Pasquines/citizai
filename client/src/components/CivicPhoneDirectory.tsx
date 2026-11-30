import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Phone, Sparkles, ExternalLink, Search } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface PhoneEntry {
  department: string
  category: "emergency" | "city" | "county" | "state" | "federal" | "utility" | "transit" | "social-services"
  phone: string
  description: string
  hours?: string
  url?: string
  tty?: string
}

interface CivicPhoneDirectoryProps {
  location: string
  language?: string
}

const CAT_COLORS: Record<string, string> = {
  emergency: "border-[#B31942] text-[#B31942]",
  city: "border-foreground text-foreground dark:border-blue-400 dark:text-blue-400",
  county: "border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-400",
  state: "border-amber-500 text-amber-700 dark:border-amber-400 dark:text-amber-400",
  federal: "border-teal-500 text-teal-700 dark:border-teal-400 dark:text-teal-400",
  utility: "border-orange-500 text-orange-700 dark:border-orange-400 dark:text-orange-400",
  transit: "border-lime-600 text-lime-700 dark:border-lime-400 dark:text-lime-400",
  "social-services": "border-green-600 text-green-700 dark:border-green-400 dark:text-green-400",
}

export default function CivicPhoneDirectory({ location, language = "en" }: CivicPhoneDirectoryProps) {
  const [entries, setEntries] = useState<PhoneEntry[] | null>(null)
  const [expanded, setExpanded] = useState(false)
  const [search, setSearch] = useState("")
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/phone-directory", { location, language })
      return res.json()
    },
    onSuccess: (data) => { setEntries(data.entries || []); setExpanded(true) },
    onError: () => toast({ title: "Could not load phone directory", variant: "destructive" }),
  })

  const filtered = entries?.filter(e =>
    !search || e.department.toLowerCase().includes(search.toLowerCase()) || e.category.includes(search.toLowerCase())
  ) ?? []

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-foreground" />
            Government phone directory
          </div>
          <Button variant="ghost" size="sm" disabled={mutation.isPending}
            onClick={() => { if (entries) { setExpanded(v => !v); return }; mutation.mutate() }}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {!entries && !mutation.isPending ? "View numbers" : expanded ? "Hide" : "Show"}
          </Button>
        </CardTitle>
      </CardHeader>
      {expanded && entries && (
        <CardContent className="space-y-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search departments..." value={search} onChange={e => setSearch(e.target.value)} className="pl-7 text-sm h-8" />
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {filtered.map((e, i) => (
              <div key={i} className="flex items-start gap-2 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-xs font-medium">{e.department}</p>
                    <Badge variant="outline" className={`text-xs ${CAT_COLORS[e.category]}`}>{e.category}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{e.description}</p>
                  {e.hours && <p className="text-xs text-muted-foreground">{e.hours}</p>}
                </div>
                <div className="flex flex-col items-end gap-0.5">
                  <a href={`tel:${e.phone}`} className="text-xs font-medium text-foreground dark:text-blue-400 hover:underline whitespace-nowrap">{e.phone}</a>
                  {e.tty && <span className="text-xs text-muted-foreground">TTY: {e.tty}</span>}
                  {e.url && <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:underline flex items-center gap-0.5"><ExternalLink className="h-2.5 w-2.5" />Web</a>}
                </div>
              </div>
            ))}
            {filtered.length === 0 && <p className="text-xs text-muted-foreground text-center py-2">No results for "{search}"</p>}
          </div>
          <p className="text-xs text-muted-foreground">AI-generated. Phone numbers may change — verify at your city's official website.</p>
        </CardContent>
      )}
    </Card>
  )
}

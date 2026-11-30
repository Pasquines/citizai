import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, UserSearch, ExternalLink, Phone, Mail } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface LegislatorInfo {
  name: string
  title: string
  party: string
  chamber: "senate" | "house" | "state-senate" | "state-house"
  state: string
  district?: string
  phone?: string
  email?: string
  website?: string
  committees: string[]
  nextElection?: string
}

const PARTY_COLORS: Record<string, string> = {
  "D": "bg-secondary text-white",
  "R": "bg-[#B31942] text-white",
  "I": "bg-purple-600 text-white",
}

const CHAMBER_LABELS: Record<string, string> = {
  "senate": "U.S. Senate",
  "house": "U.S. House",
  "state-senate": "State Senate",
  "state-house": "State House",
}

export default function CivicLegislatorSearch() {
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<LegislatorInfo[] | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/legislator-search", { query })
      return res.json()
    },
    onSuccess: (data) => setResult(data.legislators || []),
    onError: () => toast({ title: "Search failed", variant: "destructive" }),
  })

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <UserSearch className="h-5 w-5 text-foreground" />
          Find your legislators
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Input
            placeholder="Name, state, or zip code..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && query.trim()) mutation.mutate() }}
            className="text-sm"
          />
          <Button
            size="default"
            onClick={() => mutation.mutate()}
            disabled={!query.trim() || mutation.isPending}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
          </Button>
        </div>

        {result && result.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-2">No legislators found. Try a state name or zip code.</p>
        )}

        {result && result.length > 0 && (
          <div className="space-y-3">
            {result.map((l, i) => (
              <div key={i} className="border rounded-md p-3 space-y-2">
                <div className="flex items-start gap-2 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <p className="text-sm font-semibold">{l.name}</p>
                      {l.party && (
                        <span className={`text-xs px-1.5 py-0.5 rounded font-bold ${PARTY_COLORS[l.party] ?? "bg-muted text-muted-foreground"}`}>
                          {l.party}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{l.title} · {l.state}{l.district ? ` · District ${l.district}` : ""}</p>
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">{CHAMBER_LABELS[l.chamber] ?? l.chamber}</Badge>
                </div>

                {l.committees.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {l.committees.map((c, ci) => (
                      <Badge key={ci} variant="secondary" className="text-xs">{c}</Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-3 text-xs">
                  {l.phone && (
                    <a href={`tel:${l.phone}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <Phone className="h-3 w-3" />{l.phone}
                    </a>
                  )}
                  {l.email && (
                    <a href={`mailto:${l.email}`} className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <Mail className="h-3 w-3" />{l.email}
                    </a>
                  )}
                  {l.website && (
                    <a href={l.website} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-foreground dark:text-blue-400 hover:underline">
                      <ExternalLink className="h-3 w-3" />Official website
                    </a>
                  )}
                </div>
                {l.nextElection && (
                  <p className="text-xs text-muted-foreground">Next election: {l.nextElection}</p>
                )}
              </div>
            ))}
            <p className="text-xs text-muted-foreground">AI-generated data. Verify with official government websites.</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

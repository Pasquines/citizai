import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Users, Scale } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

interface CandidateProfile {
  name: string
  party: string
  position: string
  keyPositions: { issue: string; stance: string }[]
  background: string
  website?: string
}

export default function CivicCandidateCompare() {
  const [candidate1, setCandidate1] = useState("")
  const [candidate2, setCandidate2] = useState("")
  const [result, setResult] = useState<{ a: CandidateProfile; b: CandidateProfile; race: string } | null>(null)
  const { toast } = useToast()

  const PARTY_COLORS: Record<string, string> = {
    "D": "bg-[#0A3161] text-white",
    "R": "bg-[#B31942] text-white",
    "I": "bg-purple-600 text-white",
    "G": "bg-green-600 text-white",
    "L": "bg-amber-600 text-white",
  }

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/compare-candidates", { candidateA: candidate1, candidateB: candidate2 })
      return res.json()
    },
    onSuccess: (data) => setResult(data),
    onError: () => toast({ title: "Could not compare candidates", variant: "destructive" }),
  })

  const renderProfile = (c: CandidateProfile) => (
    <div className="flex-1 min-w-0 space-y-2">
      <div>
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <p className="text-sm font-semibold">{c.name}</p>
          {c.party && (
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${PARTY_COLORS[c.party] ?? "bg-muted text-foreground"}`}>
              {c.party}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{c.position}</p>
      </div>
      <p className="text-xs text-muted-foreground leading-relaxed">{c.background}</p>
      {c.keyPositions?.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium">Key positions:</p>
          {c.keyPositions.map((kp, i) => (
            <div key={i} className="text-xs">
              <span className="font-medium">{kp.issue}: </span>
              <span className="text-muted-foreground">{kp.stance}</span>
            </div>
          ))}
        </div>
      )}
      {c.website && (
        <a href={c.website} target="_blank" rel="noopener noreferrer"
          className="text-xs text-[#0A3161] dark:text-blue-400 underline">
          Official website →
        </a>
      )}
    </div>
  )

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Scale className="h-5 w-5 text-[#0A3161]" />
          Compare candidates
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Input
            placeholder="Candidate 1 name"
            value={candidate1}
            onChange={e => setCandidate1(e.target.value)}
            className="text-sm"
          />
          <Input
            placeholder="Candidate 2 name"
            value={candidate2}
            onChange={e => setCandidate2(e.target.value)}
            className="text-sm"
          />
        </div>
        <Button
          onClick={() => mutation.mutate()}
          disabled={!candidate1.trim() || !candidate2.trim() || mutation.isPending}
          className="w-full"
        >
          {mutation.isPending ? (
            <><Loader2 className="h-4 w-4 animate-spin mr-2" />Comparing...</>
          ) : "Compare"}
        </Button>

        {result && (
          <div className="space-y-3">
            {result.race && (
              <Badge variant="outline" className="text-xs">{result.race}</Badge>
            )}
            <div className="flex gap-4">
              {renderProfile(result.a)}
              <div className="w-px bg-border" />
              {renderProfile(result.b)}
            </div>
            <p className="text-xs text-muted-foreground">AI-generated comparison. Verify with official sources before voting.</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Users, Scale } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { useInterfaceCopy } from "@/lib/interface-language"

interface CandidateProfile {
  name: string
  party: string
  position: string
  keyPositions: { issue: string; stance: string }[]
  background: string
  website?: string
}

export default function CivicCandidateCompare() {
  const ui = useInterfaceCopy()
  const [candidate1, setCandidate1] = useState("")
  const [candidate2, setCandidate2] = useState("")
  const [result, setResult] = useState<{ a: CandidateProfile; b: CandidateProfile; race: string } | null>(null)
  const { toast } = useToast()

  const PARTY_COLORS: Record<string, string> = {
    "D": "bg-secondary text-white",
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
    onError: () => toast({ title: ui("Could not compare candidates", "No se pudo comparar a los candidatos"), variant: "destructive" }),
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
          <p className="text-xs font-medium">{ui("Key positions:", "Posturas principales:")}</p>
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
          className="text-xs text-foreground dark:text-blue-400 underline">
          {ui("Official website →", "Sitio web oficial →")}
        </a>
      )}
    </div>
  )

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Scale className="h-5 w-5 text-foreground" />
          {ui("Compare candidates", "Comparar candidatos")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Input
            placeholder={ui("Candidate 1 name", "Nombre del candidato 1")}
            value={candidate1}
            onChange={e => setCandidate1(e.target.value)}
            className="text-sm"
          />
          <Input
            placeholder={ui("Candidate 2 name", "Nombre del candidato 2")}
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
            <><Loader2 className="h-4 w-4 animate-spin mr-2" />{ui("Comparing...", "Comparando...")}</>
          ) : ui("Compare", "Comparar")}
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
            <p className="text-xs text-muted-foreground">{ui("AI-generated comparison. Verify with official sources before voting.", "Comparación generada por IA. Verifica la información con fuentes oficiales antes de votar.")}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, Star, Award } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"

interface CivicProgressTrackerProps {
  positions: number
  reports: number
  savedArticles: number
  followedArticles: number
  hasProfile: boolean
  hasVoterStatus?: boolean
}

interface Level {
  name: string
  minScore: number
  color: string
}

const LEVELS: Level[] = [
  { name: "Observer",    minScore: 0,   color: "text-muted-foreground" },
  { name: "Participant", minScore: 10,  color: "text-blue-600 dark:text-blue-400" },
  { name: "Advocate",   minScore: 25,  color: "text-green-600 dark:text-green-400" },
  { name: "Organizer",  minScore: 50,  color: "text-purple-600 dark:text-purple-400" },
  { name: "Champion",   minScore: 100, color: "text-[#B31942]" },
]

export default function CivicProgressTracker({
  positions,
  reports,
  savedArticles,
  followedArticles,
  hasProfile,
  hasVoterStatus,
}: CivicProgressTrackerProps) {
  const ui = useInterfaceCopy()
  const levels: Record<string, string> = {
    Observer: "Observador", Participant: "Participante", Advocate: "Defensor", Organizer: "Organizador", Champion: "Promotor",
  }
  const levelName = (name: string) => ui(name, levels[name] ?? name)
  const score =
    positions * 5 +
    reports * 5 +
    savedArticles * 1 +
    followedArticles * 2 +
    (hasProfile ? 5 : 0) +
    (hasVoterStatus ? 10 : 0)

  const currentLevel = [...LEVELS].reverse().find(l => score >= l.minScore) ?? LEVELS[0]
  const nextLevel = LEVELS[LEVELS.indexOf(currentLevel) + 1]
  const pct = nextLevel
    ? Math.min(100, Math.round(((score - currentLevel.minScore) / (nextLevel.minScore - currentLevel.minScore)) * 100))
    : 100

  const breakdown = [
    { label: ui("Positions taken", "Posturas registradas"), value: positions, pts: positions * 5 },
    { label: ui("Issues reported", "Problemas reportados"), value: reports, pts: reports * 5 },
    { label: ui("Articles followed", "Artículos seguidos"), value: followedArticles, pts: followedArticles * 2 },
    { label: ui("Articles saved", "Artículos guardados"), value: savedArticles, pts: savedArticles * 1 },
    { label: ui("Profile complete", "Perfil completo"), value: hasProfile ? 1 : 0, pts: hasProfile ? 5 : 0 },
    { label: ui("Voter status set", "Estado electoral configurado"), value: hasVoterStatus ? 1 : 0, pts: hasVoterStatus ? 10 : 0 },
  ].filter(b => b.pts > 0)

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-foreground" />
            {ui("Civic progress", "Progreso cívico")}
          </div>
          <div className="flex items-center gap-2">
            <Award className={`h-4 w-4 ${currentLevel.color}`} />
            <Badge variant="outline" className={`text-xs font-semibold ${currentLevel.color}`}>
              {levelName(currentLevel.name)}
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-lg">{score} pts</span>
            {nextLevel && (
              <span className="text-xs text-muted-foreground">{nextLevel.minScore - score} {ui("pts to", "pts para")} {levelName(nextLevel.name)}</span>
            )}
          </div>
          <Progress value={pct} className="h-2" />
          {nextLevel && (
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{levelName(currentLevel.name)}</span>
              <span>{levelName(nextLevel.name)}</span>
            </div>
          )}
          {!nextLevel && (
            <p className="text-xs text-[#B31942] font-medium flex items-center gap-1">
              <Star className="h-3 w-3" /> {ui("Maximum level reached!", "¡Nivel máximo alcanzado!")}
            </p>
          )}
        </div>
        {breakdown.length > 0 && (
          <div className="space-y-1.5">
            {breakdown.map(b => (
              <div key={b.label} className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{b.label}</span>
                <span className="font-medium text-foreground">+{b.pts} pts</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

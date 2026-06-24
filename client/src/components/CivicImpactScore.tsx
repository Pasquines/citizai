import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Zap, Info } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

interface CivicImpactScoreProps {
  articlesRead: number
  positions: number
  reports: number
  followedIssues: number
  daysActive: number
}

export default function CivicImpactScore({
  articlesRead,
  positions,
  reports,
  followedIssues,
  daysActive,
}: CivicImpactScoreProps) {
  const score = Math.min(
    1000,
    articlesRead * 2 + positions * 20 + reports * 20 + followedIssues * 5 + daysActive * 3
  )

  const tier =
    score >= 500 ? { label: "Civic Leader", color: "text-[#B31942]" } :
    score >= 200 ? { label: "Civic Champion", color: "text-[#0A3161]" } :
    score >= 80  ? { label: "Active Citizen", color: "text-purple-600 dark:text-purple-400" } :
    score >= 30  ? { label: "Getting Involved", color: "text-amber-600 dark:text-amber-400" } :
                   { label: "Observer", color: "text-muted-foreground" }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Zap className="h-5 w-5 text-amber-500" />
          Civic impact score
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="text-xs">Earned by reading articles, taking positions, reporting issues, and following civic issues. Max 1000 pts.</p>
            </TooltipContent>
          </Tooltip>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3">
          <div>
            <span className="text-4xl font-bold">{score}</span>
            <span className="text-muted-foreground text-sm ml-1">/ 1000</span>
          </div>
          <Badge variant="outline" className={`text-xs font-semibold ${tier.color} border-current`}>
            {tier.label}
          </Badge>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>Articles read: +{articlesRead * 2} pts</span>
          <span>Positions: +{positions * 20} pts</span>
          <span>Reports: +{reports * 20} pts</span>
          <span>Following: +{followedIssues * 5} pts</span>
        </div>
      </CardContent>
    </Card>
  )
}

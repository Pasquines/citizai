import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Crown } from "lucide-react"

interface Official {
  rank: number
  title: string
  name: string
  chamber?: string
  note?: string
}

// US government power ranking (federal branch)
const POWER_RANKING: Official[] = [
  { rank: 1, title: "President", name: "Head of State & Government", note: "Executive branch" },
  { rank: 2, title: "Vice President", name: "President of the Senate", note: "Executive branch" },
  { rank: 3, title: "Speaker of the House", name: "House of Representatives", note: "Legislative branch" },
  { rank: 4, title: "Senate President Pro Tempore", name: "U.S. Senate", note: "Legislative branch" },
  { rank: 5, title: "Secretary of State", name: "Department of State", note: "Cabinet" },
  { rank: 6, title: "Governor", name: "Your state government", note: "State executive" },
  { rank: 7, title: "U.S. Senator", name: "Your two senators", note: "Federal legislative" },
  { rank: 8, title: "U.S. Representative", name: "Your congressional district", note: "Federal legislative" },
  { rank: 9, title: "State Legislator", name: "State house/senate", note: "State legislative" },
  { rank: 10, title: "Mayor / County Executive", name: "Local government", note: "Local executive" },
]

const RANK_COLORS: Record<number, string> = {
  1: "text-amber-500",
  2: "text-slate-400",
  3: "text-amber-700 dark:text-amber-600",
}

export default function CivicPowerRanking() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Crown className="h-5 w-5 text-amber-500" />
          Who represents you
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1.5">
          {POWER_RANKING.map((official) => (
            <div key={official.rank} className="flex items-center gap-3 py-1">
              <span className={`text-xs font-bold w-5 text-right shrink-0 ${RANK_COLORS[official.rank] ?? "text-muted-foreground"}`}>
                {official.rank}
              </span>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium">{official.title}</span>
                <span className="text-xs text-muted-foreground ml-1.5">— {official.name}</span>
              </div>
              <Badge variant="outline" className="text-xs shrink-0 text-muted-foreground">
                {official.note}
              </Badge>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Use "Find Officials" in the Civic Toolbox to see your current representatives by name.
        </p>
      </CardContent>
    </Card>
  )
}

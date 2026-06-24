import { useQuery } from "@tanstack/react-query"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { TrendingUp } from "lucide-react"

interface TrendingIssuesProps {
  onKeywordClick?: (keyword: string) => void
}

export default function TrendingIssues({ onKeywordClick }: TrendingIssuesProps) {
  const { data: trending, isLoading } = useQuery<Array<{ keyword: string; count: number }>>({
    queryKey: ["/api/feed/trending"],
    staleTime: 30 * 60 * 1000,
  })

  if (isLoading) {
    return (
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-6 w-20 rounded-full" />
        ))}
      </div>
    )
  }

  if (!trending || trending.length === 0) return null

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <TrendingUp className="h-4 w-4" />
        Trending in your feed
      </div>
      <div className="flex flex-wrap gap-2">
        {trending.map(({ keyword, count }) => (
          <button
            key={keyword}
            onClick={() => onKeywordClick?.(keyword)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-sm hover-elevate active-elevate-2 transition-colors cursor-pointer"
            title={`${count} recent article${count !== 1 ? "s" : ""}`}
          >
            <span className="capitalize">{keyword}</span>
            <span className="text-xs text-muted-foreground font-medium">{count}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

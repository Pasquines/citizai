import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/react"
import { Users, FileText, AlertTriangle, Bookmark } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { apiRequest } from "@/lib/queryClient"

export default function CivicStatsBanner() {
  const { user: clerkUser } = useUser()
  const user = clerkUser ? { id: clerkUser.externalId ?? clerkUser.id } : null

  const { data: positions, isLoading: posLoading } = useQuery<any[]>({
    queryKey: ['/api/user', user?.id, 'positions'],
    queryFn: async () => {
      if (!user?.id) return []
      const res = await apiRequest("GET", `/api/user/${user.id}/positions`)
      return res.ok ? res.json() : []
    },
    enabled: !!user?.id,
  })

  const { data: reports, isLoading: repLoading } = useQuery<any[]>({
    queryKey: ['/api/user', user?.id, 'reports'],
    queryFn: async () => {
      if (!user?.id) return []
      const res = await apiRequest("GET", `/api/user/${user.id}/reports`)
      return res.ok ? res.json() : []
    },
    enabled: !!user?.id,
  })

  const { data: prefs, isLoading: prefsLoading } = useQuery<any>({
    queryKey: ['/api/user/preferences', user?.id],
    queryFn: async () => {
      if (!user?.id) return null
      const res = await apiRequest("GET", `/api/user/preferences/${user.id}`)
      return res.ok ? res.json() : null
    },
    enabled: !!user?.id,
  })

  const stats = [
    {
      icon: FileText,
      label: "Positions",
      value: positions?.length ?? 0,
      color: "text-blue-600 dark:text-blue-400",
    },
    {
      icon: AlertTriangle,
      label: "Reports",
      value: reports?.length ?? 0,
      color: "text-amber-600 dark:text-amber-400",
    },
    {
      icon: Users,
      label: "Issues followed",
      value: prefs?.followedIssues?.length ?? 0,
      color: "text-purple-600 dark:text-purple-400",
    },
    {
      icon: Bookmark,
      label: "Saved",
      value: prefs?.readLaterArticles?.length ?? 0,
      color: "text-green-600 dark:text-green-400",
    },
  ]

  const isLoading = posLoading || repLoading || prefsLoading

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map((s) => {
        const Icon = s.icon
        return (
          <div
            key={s.label}
            className="bg-card border rounded-md px-3 py-3 flex flex-col items-center gap-1"
          >
            <Icon className={`h-4 w-4 ${s.color}`} />
            {isLoading ? (
              <Skeleton className="h-6 w-8" />
            ) : (
              <span className="text-xl font-bold">{s.value}</span>
            )}
            <span className="text-xs text-muted-foreground text-center">{s.label}</span>
          </div>
        )
      })}
    </div>
  )
}

import { useQuery, useMutation } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { useLocation } from "wouter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Users, MessageSquarePlus, Heart, Bell, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { queryClient, apiRequest } from "@/lib/queryClient"
import type { CivicPosition } from "@shared/schema"

const stanceConfig: Record<string, { label: string; className: string }> = {
  'strongly-support': { label: 'Strongly support', className: 'bg-green-700 text-white hover:bg-green-700' },
  'support': { label: 'Support', className: 'bg-green-500 text-white hover:bg-green-500' },
  'neutral': { label: 'Neutral', className: 'bg-gray-400 text-white hover:bg-gray-400' },
  'oppose': { label: 'Oppose', className: 'bg-red-400 text-white hover:bg-red-400' },
  'strongly-oppose': { label: 'Strongly oppose', className: 'bg-red-600 text-white hover:bg-red-600' },
}

const priorityConfig: Record<string, { label: string }> = {
  'high': { label: 'High priority' },
  'medium': { label: 'Medium priority' },
  'low': { label: 'Low priority' },
}

export default function MyActions() {
  const [, setLocation] = useLocation()
  const { user } = useAuth()
  const { toast } = useToast()

  const { data: userProfile } = useQuery({
    queryKey: ['/api/user/preferences', user?.id],
    queryFn: async () => {
      if (!user?.id) return null
      const res = await fetch(`/api/user/preferences/${user.id}`)
      if (!res.ok) return null
      return res.json()
    },
    enabled: !!user?.id,
  })

  const { data: positions, isLoading: positionsLoading } = useQuery<CivicPosition[]>({
    queryKey: ['/api/user', user?.id, 'positions'],
    queryFn: async () => {
      if (!user?.id) return []
      const res = await fetch(`/api/user/${user.id}/positions`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: !!user?.id,
  })

  const deletePosition = useMutation({
    mutationFn: async (positionId: string) => {
      await apiRequest('DELETE', `/api/user/${user?.id}/positions/${positionId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user', user?.id, 'positions'] })
      toast({ title: "Position removed" })
    },
    onError: () => {
      toast({ title: "Could not remove position", variant: "destructive" })
    },
  })

  const followedIssues = userProfile?.followedIssues || []

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#0A3161]" />
            <h1 className="text-xl font-semibold">My actions</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-[#B31942]" />
                Issues you follow
              </CardTitle>
            </CardHeader>
            <CardContent>
              {followedIssues.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  You haven't followed any issues yet. Follow articles from your feed to track them here.
                </p>
              ) : (
                <div className="space-y-2">
                  {followedIssues.map((issue: string, index: number) => (
                    <div key={index} className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
                      <Bell className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{issue}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquarePlus className="h-5 w-5 text-[#0A3161]" />
                Your positions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {positionsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : positions && positions.length > 0 ? (
                <div className="space-y-3">
                  {positions.map((position) => {
                    const stance = stanceConfig[position.stance] ?? { label: position.stance, className: 'bg-gray-400 text-white hover:bg-gray-400' }
                    const prio = priorityConfig[position.priority] ?? { label: position.priority }
                    return (
                      <div
                        key={position.id}
                        className="flex items-start justify-between gap-3 p-3 rounded-md bg-muted/50"
                        data-testid={`position-item-${position.id}`}
                      >
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <p className="font-medium text-sm leading-snug">{position.issue}</p>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge className={stance.className} data-testid={`position-stance-${position.id}`}>
                              {stance.label}
                            </Badge>
                            <Badge variant="outline" data-testid={`position-priority-${position.id}`}>
                              {prio.label}
                            </Badge>
                          </div>
                          {position.reasoning && (
                            <p className="text-xs text-muted-foreground line-clamp-2">{position.reasoning}</p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deletePosition.mutate(position.id)}
                          disabled={deletePosition.isPending}
                          data-testid={`button-delete-position-${position.id}`}
                          className="flex-shrink-0 text-muted-foreground"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-center py-4 space-y-3">
                  <p className="text-muted-foreground">
                    Positions you take on civic issues will appear here. Use the "Take position" action from your dashboard to record your stance.
                  </p>
                  <Button onClick={() => setLocation('/')}>
                    Take a position
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <Badge variant="secondary">Tip</Badge>
                  <span>Engage with articles in your feed to build your civic action history</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

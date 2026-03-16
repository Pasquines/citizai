import { useQuery } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { useLocation } from "wouter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Users, MessageSquarePlus, Heart, Bell } from "lucide-react"

export default function MyActions() {
  const [, setLocation] = useLocation()
  const { user } = useAuth()

  const { data: userProfile } = useQuery({
    queryKey: ['/api/user/preferences', user?.id],
    queryFn: async () => {
      if (!user?.id) return null
      const res = await fetch(`/api/user/preferences/${user.id}`)
      if (!res.ok) return null
      return res.json()
    },
    enabled: !!user?.id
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
              <p className="text-muted-foreground text-center py-4">
                Positions you take on civic issues will appear here. Use the "Take Position" action to record your stance on important issues.
              </p>
              <div className="flex justify-center">
                <Button onClick={() => setLocation('/')}>
                  Take a Position
                </Button>
              </div>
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

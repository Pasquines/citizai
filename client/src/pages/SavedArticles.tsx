import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { useLocation } from "wouter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Bookmark, ExternalLink, Trash2, Calendar } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"

interface Article {
  id: string
  title: string
  summary: string
  source: string
  url: string
  publishedAt: string
  matchedInterests?: string[]
}

export default function SavedArticles() {
  const [, setLocation] = useLocation()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: articles = [], isLoading } = useQuery<Article[]>({
    queryKey: ['/api/user', user?.id, 'saved-articles'],
    queryFn: async () => {
      if (!user?.id) return []
      const res = await fetch(`/api/user/${user.id}/saved-articles`)
      if (!res.ok) throw new Error('Failed to fetch saved articles')
      return res.json()
    },
    enabled: !!user?.id
  })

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

  const removeArticleMutation = useMutation({
    mutationFn: async (articleId: string) => {
      const currentSaved = userProfile?.readLaterArticles || []
      const newSaved = currentSaved.filter((id: string) => id !== articleId)
      await apiRequest('PUT', `/api/user/${user?.id}/read-later`, { articleIds: newSaved })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user', user?.id, 'saved-articles'] })
      queryClient.invalidateQueries({ queryKey: ['/api/user/preferences', user?.id] })
    }
  })

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-semibold">Saved articles</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-6 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-4 bg-muted rounded w-full mb-2" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : articles.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Bookmark className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h2 className="text-lg font-medium mb-2">No saved articles yet</h2>
              <p className="text-muted-foreground mb-4">
                Articles you save for later will appear here.
              </p>
              <Button onClick={() => setLocation('/')}>
                Browse Articles
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground mb-4">
              {articles.length} saved article{articles.length !== 1 ? 's' : ''}
            </p>
            
            {articles.map(article => (
              <Card key={article.id} className="hover-elevate transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-4">
                    <CardTitle className="text-lg leading-tight">
                      {article.title}
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeArticleMutation.mutate(article.id)}
                      disabled={removeArticleMutation.isPending}
                      className="flex-shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span>{article.source}</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(article.publishedAt)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {article.summary}
                  </p>
                  
                  {article.matchedInterests && article.matchedInterests.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {article.matchedInterests.map(interest => (
                        <Badge key={interest} variant="secondary" className="text-xs">
                          {interest}
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(article.url, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    READ ARTICLE
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

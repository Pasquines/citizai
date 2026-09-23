import { useEffect, useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { useLocation } from "wouter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Bookmark, ExternalLink, Trash2, Calendar, Search, X, StickyNote, ChevronDown, ChevronUp } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { useToast } from "@/hooks/use-toast"

interface Article {
  id: string
  title: string
  summary: string
  source: string
  url: string
  publishedAt: string
  matchedInterests?: string[]
}

function useArticleNotes() {
  const [notes, setNotes] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem("citizai-article-notes") || "{}")
    } catch { return {} }
  })

  const saveNote = (articleId: string, note: string) => {
    setNotes(prev => {
      const next = { ...prev }
      if (note.trim()) {
        next[articleId] = note
      } else {
        delete next[articleId]
      }
      localStorage.setItem("citizai-article-notes", JSON.stringify(next))
      return next
    })
  }

  return { notes, saveNote }
}

function inferCategory(source: string, matchedInterests?: string[]): { label: string; color: string } | null {
  const src = source.toLowerCase()
  const interests = (matchedInterests || []).join(" ").toLowerCase()
  const combined = src + " " + interests
  if (combined.includes("congress") || combined.includes("senate") || combined.includes("federal") || combined.includes("white house") || combined.includes("national")) {
    return { label: "Federal", color: "text-[#0A3161] border-[#0A3161]" }
  }
  if (combined.includes("state") || combined.includes("governor") || combined.includes("legislature") || combined.includes("assembly")) {
    return { label: "State", color: "text-purple-600 border-purple-500 dark:text-purple-400 dark:border-purple-400" }
  }
  if (combined.includes("local") || combined.includes("city") || combined.includes("county") || combined.includes("mayor") || combined.includes("school board")) {
    return { label: "Local", color: "text-green-700 border-green-600 dark:text-green-400 dark:border-green-400" }
  }
  return null
}

export default function SavedArticles() {
  const [, setLocation] = useLocation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [expandedNote, setExpandedNote] = useState<string | null>(null)
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({})
  const [pendingRemoval, setPendingRemoval] = useState<Article | null>(null)
  const { notes, saveNote } = useArticleNotes()

  const { data: articles = [], isLoading } = useQuery<Article[]>({
    queryKey: ["/api/user", user?.id, "saved-articles"],
    queryFn: async () => {
      if (!user?.id) return []
      const res = await fetch(`/api/user/${user.id}/saved-articles`)
      if (!res.ok) throw new Error("Failed to fetch saved articles")
      return res.json()
    },
    enabled: !!user?.id,
  })

  const { data: userProfile } = useQuery({
    queryKey: ["/api/user/preferences", user?.id],
    queryFn: async () => {
      if (!user?.id) return null
      const res = await fetch(`/api/user/preferences/${user.id}`)
      if (!res.ok) return null
      return res.json()
    },
    enabled: !!user?.id,
  })

  const removeArticleMutation = useMutation({
    mutationFn: async (articleId: string) => {
      const currentSaved = userProfile?.readLaterArticles || []
      const newSaved = currentSaved.filter((id: string) => id !== articleId)
      await apiRequest("PUT", `/api/user/${user?.id}/read-later`, { articleIds: newSaved })
      return articleId
    },
    onSuccess: (articleId) => {
      queryClient.setQueryData(
        ["/api/user", user?.id, "saved-articles"],
        (prev: Article[] | undefined) => (prev ?? []).filter((a) => a.id !== articleId)
      )
      queryClient.invalidateQueries({ queryKey: ["/api/user", user?.id, "saved-articles"] })
      queryClient.invalidateQueries({ queryKey: ["/api/user/preferences", user?.id] })
      toast({ title: "Article removed from saved list" })
    },
    onError: () => {
      toast({ title: "Could not remove article", description: "Please try again.", variant: "destructive" })
    },
  })

  useEffect(() => {
    if (!pendingRemoval) return
    const timeout = window.setTimeout(() => {
      removeArticleMutation.mutate(pendingRemoval.id)
      setPendingRemoval(null)
    }, 5000)
    return () => window.clearTimeout(timeout)
  }, [pendingRemoval, removeArticleMutation.mutate])

  const allTags = Array.from(
    new Set(articles.flatMap((a) => a.matchedInterests || []))
  ).sort()

  const filtered = articles.filter((a) => {
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q) ||
      a.source.toLowerCase().includes(q)
    const matchesTag = !selectedTag || (a.matchedInterests || []).includes(selectedTag)
    return matchesSearch && matchesTag
  })

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })

  const toggleNote = (articleId: string) => {
    if (expandedNote === articleId) {
      setExpandedNote(null)
    } else {
      setDraftNotes(prev => ({ ...prev, [articleId]: notes[articleId] || "" }))
      setExpandedNote(articleId)
    }
  }

  const commitNote = (articleId: string) => {
    saveNote(articleId, draftNotes[articleId] || "")
    setExpandedNote(null)
    toast({ title: notes[articleId] ? "Note updated" : "Note saved" })
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-primary" />
            <h1 className="text-xl font-semibold">Saved articles</h1>
          </div>
          {articles.length > 0 && (
            <Badge variant="secondary" className="ml-auto">
              {articles.length}
            </Badge>
          )}
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        {pendingRemoval && (
          <div role="status" className="mb-4 flex flex-wrap items-center gap-3 rounded-md border bg-muted/50 p-3 text-sm">
            <span className="flex-1 min-w-0">
              Removing <strong>{pendingRemoval.title}</strong> in 5 seconds.
            </span>
            <Button size="sm" variant="outline" onClick={() => setPendingRemoval(null)} data-testid="button-undo-remove">
              Undo
            </Button>
            <Button size="sm" variant="destructive" onClick={() => {
              removeArticleMutation.mutate(pendingRemoval.id)
              setPendingRemoval(null)
            }} data-testid="button-confirm-remove">
              Remove now
            </Button>
          </div>
        )}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-6 space-y-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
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
              <Button onClick={() => setLocation("/")}>Browse articles</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search saved articles…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9"
                data-testid="input-saved-search"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Interest tag filter */}
            {allTags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedTag(null)}
                  className={[
                    "px-3 py-1 rounded-full text-xs border transition-colors",
                    !selectedTag
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover-elevate",
                  ].join(" ")}
                >
                  All
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                    className={[
                      "px-3 py-1 rounded-full text-xs border transition-colors",
                      selectedTag === tag
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover-elevate",
                    ].join(" ")}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}

            <p className="text-sm text-muted-foreground">
              {filtered.length} of {articles.length} saved article{articles.length !== 1 ? "s" : ""}
              {searchQuery || selectedTag ? " (filtered)" : ""}
            </p>

            {filtered.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <p className="text-muted-foreground">No articles match your search.</p>
                </CardContent>
              </Card>
            ) : (
              filtered.map((article) => {
                const category = inferCategory(article.source, article.matchedInterests)
                const hasNote = !!notes[article.id]
                const isNoteOpen = expandedNote === article.id
                return (
                  <Card key={article.id} className="hover-elevate">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            {category && (
                              <Badge variant="outline" className={`text-xs shrink-0 ${category.color}`}>
                                {category.label}
                              </Badge>
                            )}
                            {hasNote && !isNoteOpen && (
                              <Badge variant="secondary" className="text-xs shrink-0">
                                <StickyNote className="h-3 w-3 mr-1" />
                                Note
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="text-base leading-snug">{article.title}</CardTitle>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setPendingRemoval(article)}
                          disabled={!!pendingRemoval || removeArticleMutation.isPending || !userProfile}
                          aria-label={`Remove ${article.title} from saved articles`}
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                          data-testid={`button-remove-${article.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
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
                          {article.matchedInterests.map((interest) => (
                            <Badge
                              key={interest}
                              variant="secondary"
                              className="text-xs cursor-pointer"
                              onClick={() => setSelectedTag(interest === selectedTag ? null : interest)}
                            >
                              {interest}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* Notes section */}
                      {isNoteOpen && (
                        <div className="mb-3 space-y-2 border rounded-md p-3 bg-muted/30">
                          <Textarea
                            placeholder="Add a personal note about this article…"
                            value={draftNotes[article.id] || ""}
                            onChange={(e) => setDraftNotes(prev => ({ ...prev, [article.id]: e.target.value }))}
                            className="text-sm min-h-[80px] resize-none"
                            data-testid={`textarea-note-${article.id}`}
                          />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => commitNote(article.id)}>
                              Save note
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setExpandedNote(null)}>
                              Cancel
                            </Button>
                            {hasNote && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive ml-auto"
                                onClick={() => {
                                  saveNote(article.id, "")
                                  setExpandedNote(null)
                                  toast({ title: "Note deleted" })
                                }}
                              >
                                Delete note
                              </Button>
                            )}
                          </div>
                        </div>
                      )}

                      {hasNote && !isNoteOpen && (
                        <div className="mb-3 bg-muted/30 rounded-md px-3 py-2 text-sm text-muted-foreground italic line-clamp-2">
                          "{notes[article.id]}"
                        </div>
                      )}

                      <div className="flex items-center gap-2 flex-wrap">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(article.url, "_blank")}
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Read article
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleNote(article.id)}
                          data-testid={`button-note-${article.id}`}
                        >
                          <StickyNote className="h-4 w-4 mr-2" />
                          {isNoteOpen ? (
                            <><ChevronUp className="h-3 w-3" /> Close note</>
                          ) : hasNote ? "Edit note" : "Add note"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        )}
      </main>
    </div>
  )
}

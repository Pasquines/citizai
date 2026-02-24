import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent } from "@/components/ui/card"
import ArticleCard from "./ArticleCard"

interface Article {
  id: string
  title: string
  summary: string
  source: string
  publishedAt: Date
  url: string
  matchedInterests?: string[]
  eventDate?: Date
  language?: string
}

interface FeedTabsProps {
  personalizedFeed: Article[]
  discoverFeed: Article[]
  onSummarize?: (articleId: string) => void
  onReadLater?: (articleId: string) => void
  onFollow?: (articleId: string) => void
  readLaterArticles?: string[]
  followedArticles?: string[]
  userLanguage?: string
  isLoading?: boolean
}

function FeedSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <CardContent className="pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <div className="flex gap-2 pt-1">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default function FeedTabs({ personalizedFeed, discoverFeed, onSummarize, onReadLater, onFollow, readLaterArticles = [], followedArticles = [], userLanguage, isLoading = false }: FeedTabsProps) {
  return (
    <Tabs defaultValue="for-you" className="w-full" data-testid="tabs-feed">
      <TabsList className="grid w-full grid-cols-2 mb-6">
        <TabsTrigger value="for-you" data-testid="tab-for-you">For You</TabsTrigger>
        <TabsTrigger value="discover" data-testid="tab-discover">Discover</TabsTrigger>
      </TabsList>
      
      <TabsContent value="for-you" className="space-y-4" data-testid="content-for-you">
        {isLoading ? (
          <FeedSkeleton />
        ) : personalizedFeed.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              No personalized articles yet. Complete your onboarding to see relevant civic content.
            </p>
          </div>
        ) : (
          personalizedFeed.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onSummarize={onSummarize}
              onReadLater={onReadLater}
              onFollow={onFollow}
              isReadLater={readLaterArticles.includes(article.id)}
              isFollowing={followedArticles.includes(article.id)}
              userLanguage={userLanguage}
            />
          ))
        )}
      </TabsContent>
      
      <TabsContent value="discover" className="space-y-4" data-testid="content-discover">
        {isLoading ? (
          <FeedSkeleton />
        ) : discoverFeed.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              No articles available at the moment.
            </p>
          </div>
        ) : (
          discoverFeed.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onSummarize={onSummarize}
              onReadLater={onReadLater}
              onFollow={onFollow}
              isReadLater={readLaterArticles.includes(article.id)}
              isFollowing={followedArticles.includes(article.id)}
              userLanguage={userLanguage}
            />
          ))
        )}
      </TabsContent>
    </Tabs>
  )
}
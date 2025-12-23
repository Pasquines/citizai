import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
}

export default function FeedTabs({ personalizedFeed, discoverFeed, onSummarize, onReadLater, onFollow, readLaterArticles = [], followedArticles = [], userLanguage }: FeedTabsProps) {
  return (
    <Tabs defaultValue="for-you" className="w-full" data-testid="tabs-feed">
      <TabsList className="grid w-full grid-cols-2 mb-6">
        <TabsTrigger value="for-you" data-testid="tab-for-you">For You</TabsTrigger>
        <TabsTrigger value="discover" data-testid="tab-discover">Discover</TabsTrigger>
      </TabsList>
      
      <TabsContent value="for-you" className="space-y-4" data-testid="content-for-you">
        {personalizedFeed.length === 0 ? (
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
        {discoverFeed.length === 0 ? (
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
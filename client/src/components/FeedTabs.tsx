import { useState, useEffect, useRef } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import ArticleCard from "./ArticleCard"
import CommentOpportunityCard, { type CommentOpportunity } from "./CommentOpportunityCard"
import MeetingCard from "./feed/MeetingCard"
import type { FeedMeetings } from "@shared/feed-cards"
import { Users, Newspaper, Building2, Megaphone, TreePine, Briefcase, Heart, Calendar, SlidersHorizontal, Search, X } from "lucide-react"
import { homeText, useInterfaceLanguage, type HomeCopyKey } from "@/lib/interface-language"
import { feedOrderChoices, feedOrderIds, type FeedOrder } from "@shared/feed-order"
import { sortNewestFirst } from "@shared/feed-quality"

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
  selectedFeedTypes?: string[]
  onToggleFeedType?: (typeId: string) => void
  onOpenFeedsModal?: () => void
  commentOpportunities?: { local: CommentOpportunity[]; national: CommentOpportunity[] }
  ownAIName?: string
  feedOrder?: FeedOrder
  onFeedOrderChange?: (order: FeedOrder) => void
  /** Prefills "where" in the comment wizard. */
  userLocation?: string | null
  /** Upcoming public meetings in the reader's place, shown as one card in For You. */
  meetings?: FeedMeetings | null
  /** Opens the reader's own AI with text they can edit first. */
  onAskAI?: (question: string) => void
}

type FeedItem = { kind: "article"; article: Article } | { kind: "comment"; item: CommentOpportunity } | { kind: "meetings"; data: FeedMeetings }
type FeedAction = Exclude<FeedItem, { kind: "article" }>

/** One action (a meetings card, a comment period) after every few articles, so actions stand out without crowding the news. */
export function interleave(articles: Article[], comments: CommentOpportunity[], every = 3, lead: FeedAction[] = []): FeedItem[] {
  const actions: FeedAction[] = [...lead, ...comments.map(item => ({ kind: "comment" as const, item }))]
  const out: FeedItem[] = []
  let next = 0
  articles.forEach((article, i) => {
    out.push({ kind: "article", article })
    if ((i + 1) % every === 0 && next < actions.length) out.push(actions[next++])
  })
  while (next < actions.length) out.push(actions[next++])
  return out
}

/** Meetings that match a search, unless the reader filtered the feed to types other than Meetings (no filter shows all). */
export function meetingsToShow(data: FeedMeetings | null | undefined, query: string, selectedFeedTypes?: string[]): FeedMeetings | null {
  if (!data?.meetings.length) return null
  if (selectedFeedTypes?.length && !selectedFeedTypes.includes("public-meetings")) return null
  const q = query.trim().toLowerCase()
  const meetings = q ? data.meetings.filter(m => `${m.title} ${m.publicBody ?? ""} ${m.location ?? ""}`.toLowerCase().includes(q)) : data.meetings
  return meetings.length ? { ...data, meetings } : null
}

const FEED_TYPE_CHIPS = [
  { id: "my-representatives", label: "Representatives", Icon: Users },
  { id: "civic-groups",       label: "Civic groups",   Icon: Heart },
  { id: "news",               label: "Local news",     Icon: Newspaper },
  { id: "government",         label: "Government",     Icon: Building2 },
  { id: "public-meetings",    label: "Meetings",       Icon: Calendar },
  { id: "environmental",      label: "Environment",    Icon: TreePine },
  { id: "business-development", label: "Economic",     Icon: Briefcase },
  { id: "advocacy",           label: "Advocacy",       Icon: Megaphone },
]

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

export default function FeedTabs({
  personalizedFeed,
  discoverFeed,
  onSummarize,
  onReadLater,
  onFollow,
  readLaterArticles = [],
  followedArticles = [],
  userLanguage,
  isLoading = false,
  selectedFeedTypes,
  onToggleFeedType,
  onOpenFeedsModal,
  commentOpportunities,
  ownAIName,
  feedOrder,
  onFeedOrderChange,
  userLocation,
  meetings,
  onAskAI,
}: FeedTabsProps) {
  const language = useInterfaceLanguage()
  const [searchQuery, setSearchQuery] = useState("")
  const [chosenTab, setChosenTab] = useState<"for-you" | "discover" | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const showFilters = selectedFeedTypes !== undefined && onToggleFeedType !== undefined
  const selectedTab = chosenTab ?? "for-you"
  const activeTab = selectedTab === "for-you" && !isLoading && personalizedFeed.length === 0 && discoverFeed.length > 0
    ? "discover"
    : selectedTab

  // Press "/" to focus the search bar (ignore when typing in inputs/textareas)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement).isContentEditable) return
      if (e.key === "/") {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  const filterArticles = (articles: Article[]) => {
    if (!searchQuery.trim()) return articles
    const q = searchQuery.toLowerCase()
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        (a.matchedInterests || []).some((i) => i.toLowerCase().includes(q))
    )
  }

  // Tailored keeps the server's order (local and note matches get a small head start).
  const filteredPersonalized = filterArticles(feedOrder === "tailored" ? personalizedFeed : sortNewestFirst(personalizedFeed))
  const filteredDiscover = filterArticles(sortNewestFirst(discoverFeed))
  const filterActions = (items: CommentOpportunity[] = []) => {
    const q = searchQuery.trim().toLowerCase()
    return q ? items.filter(i => `${i.title} ${i.summary ?? ""} ${i.issuer ?? ""}`.toLowerCase().includes(q)) : items
  }
  // For You: what names the reader's place, else the biggest national ones. Discover: national.
  const local = commentOpportunities?.local ?? []
  const forYouActions = filterActions(local.length ? local : commentOpportunities?.national.slice(0, 2))
  const discoverActions = filterActions(commentOpportunities?.national)
  const shownMeetings = meetingsToShow(meetings, searchQuery, selectedFeedTypes)
  const forYouItems = interleave(filteredPersonalized, forYouActions, 3, shownMeetings ? [{ kind: "meetings", data: shownMeetings }] : [])
  const discoverItems = interleave(filteredDiscover, discoverActions)
  // Cards ease out, in and into place as a search narrows the list, instead of jumping.
  const renderItem = (entry: FeedItem) => (
    <motion.div
      key={entry.kind === "comment" ? entry.item.id : entry.kind === "meetings" ? `meetings-${entry.data.place}` : entry.article.id}
      layout="position"
      className="h-full min-w-0"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
    >
      {renderCard(entry)}
    </motion.div>
  )
  const renderCard = (entry: FeedItem) => entry.kind === "meetings"
    ? <MeetingCard data={entry.data} onAskAI={onAskAI} />
    : entry.kind === "comment"
    ? <CommentOpportunityCard key={entry.item.id} item={entry.item} onImpact={onSummarize} ownAIName={ownAIName} userLocation={userLocation} />
    : (
      <ArticleCard
        key={entry.article.id}
        article={entry.article}
        onSummarize={onSummarize}
        onReadLater={onReadLater}
        onFollow={onFollow}
        isReadLater={readLaterArticles.includes(entry.article.id)}
        isFollowing={followedArticles.includes(entry.article.id)}
        userLanguage={userLanguage}
        ownAIName={ownAIName}
      />
    )

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => setChosenTab(value as "for-you" | "discover")}
      className="w-full"
      data-testid="tabs-feed"
    >
      {/* Search bar */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          ref={searchRef}
          placeholder={homeText("searchArticles", language)}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 pr-9"
          data-testid="input-feed-search"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            data-testid="button-clear-search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <TabsList className="grid w-full grid-cols-2 mb-4">
        <TabsTrigger value="for-you" data-testid="tab-for-you">{homeText("forYou", language)}</TabsTrigger>
        <TabsTrigger value="discover" data-testid="tab-discover">{homeText("discover", language)}</TabsTrigger>
      </TabsList>

      {onFeedOrderChange && (
        <div className="-mt-2 mb-4 flex flex-wrap items-center justify-end gap-2 text-xs" role="group" aria-label={language === "es" ? "Orden de Para ti" : "For You order"}>
          <span className="text-muted-foreground">{language === "es" ? "Para ti:" : "For You:"}</span>
          {feedOrderIds.map(id => {
            const active = (feedOrder || "tailored") === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                title={language === "es" ? feedOrderChoices[id].esHint : feedOrderChoices[id].enHint}
                onClick={() => { if (!active) onFeedOrderChange(id) }}
                data-testid={`button-feed-order-${id}`}
                className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${active
                  ? "border-[#0A3161] bg-[#0A3161] text-white dark:border-[#8fb0e0] dark:bg-[#8fb0e0] dark:text-[#0A131F]"
                  : "border-border text-muted-foreground hover:text-foreground"}`}
              >
                {language === "es" ? feedOrderChoices[id].es : feedOrderChoices[id].en}
              </button>
            )
          })}
        </div>
      )}

      {showFilters && (
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 scrollbar-none" data-testid="feed-filter-bar">
          {FEED_TYPE_CHIPS.map(({ id, label, Icon }) => {
            const active = selectedFeedTypes!.includes(id)
            return (
              <button
                key={id}
                onClick={() => onToggleFeedType!(id)}
                data-testid={`filter-chip-${id}`}
                className={[
                  "flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-md text-xs font-medium border transition-colors flex-shrink-0",
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover-elevate",
                ].join(" ")}
              >
                <Icon className="h-3 w-3" />
              {homeText(({ Representatives: "representatives", "Civic groups": "civicGroups", "Local news": "localNews", Government: "government", Meetings: "meetings", Environment: "environment", Economic: "economic", Advocacy: "advocacy" } as Record<string, HomeCopyKey>)[label], language)}
              </button>
            )
          })}
          {onOpenFeedsModal && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenFeedsModal}
              data-testid="button-open-feeds-modal"
              className="flex-shrink-0 text-muted-foreground text-xs gap-1.5"
            >
              <SlidersHorizontal className="h-3 w-3" />
              {homeText("more", language)}
            </Button>
          )}
        </div>
      )}

      <TabsContent value="for-you" className="items-stretch gap-4 data-[state=active]:grid xl:grid-cols-2" data-testid="content-for-you"
        data-motion-list={!isLoading && forYouItems.length > 0 ? "" : undefined}>
        {isLoading ? (
          <div className="xl:col-span-2"><FeedSkeleton /></div>
        ) : forYouItems.length === 0 ? (
          <motion.div className="text-center py-12 xl:col-span-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            <p className="text-muted-foreground">
              {searchQuery
                ? `${homeText("noArticlesMatchingSearch", language).replace("this search", `"${searchQuery}"`)}`
                : homeText("noArticlesMatchingFeed", language)}
            </p>
          </motion.div>
        ) : (
          <AnimatePresence initial={false} mode="popLayout">{forYouItems.map(renderItem)}</AnimatePresence>
        )}
      </TabsContent>

      <TabsContent value="discover" className="items-stretch gap-4 data-[state=active]:grid xl:grid-cols-2" data-testid="content-discover"
        data-motion-list={!isLoading && discoverItems.length > 0 ? "" : undefined}>
        {isLoading ? (
          <div className="xl:col-span-2"><FeedSkeleton /></div>
        ) : discoverItems.length === 0 ? (
          <motion.div className="text-center py-12 xl:col-span-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            <p className="text-muted-foreground">
              {searchQuery
                ? `${homeText("noArticlesMatchingSearch", language).replace(language === "es" ? "esta búsqueda" : "this search", `"${searchQuery}"`)}`
                : homeText("noArticlesAvailable", language)}
            </p>
          </motion.div>
        ) : (
          <AnimatePresence initial={false} mode="popLayout">{discoverItems.map(renderItem)}</AnimatePresence>
        )}
      </TabsContent>
    </Tabs>
  )
}

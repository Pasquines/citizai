import { useState, useEffect, useRef, lazy, Suspense } from "react"
import { SiteFooter } from "@/components/SiteFooter"
import { useLocation } from "wouter"
import { useUser, useClerk } from "@clerk/react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { locationJurisdiction } from "@shared/legislation"
import { asFeedOrder, type FeedOrder } from "@shared/feed-order"
import type { CommentOpportunity } from "@/components/CommentOpportunityCard"
import type { FeedMeetings } from "@shared/feed-cards"
import { externalAssistants, ownAssistant, type AiAssistant } from "@shared/ai-assistants"
import { civicPrompt, impactRequest, openInAssistant } from "@/lib/assistant-prompts"
import { toast } from "@/hooks/use-toast"
import { apiRequest } from "@/lib/queryClient"
import Header from "@/components/Header"
import { AppSidebar } from "@/components/UserInfoSidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import FeedTabs from "@/components/FeedTabs"
import CivicToolbox from "@/components/CivicToolbox"
import SummaryModal from "@/components/SummaryModal"
import PreferencesModal from "@/components/PreferencesModal"
import FeedsModal from "@/components/FeedsModal"
import FindOfficialsModal from "@/components/FindOfficialsModal"
import VoterStatusModal from "@/components/VoterStatusModal"
import TakePositionModal from "@/components/TakePositionModal"
import ReportIssueModal from "@/components/ReportIssueModal"
import ProfileEnrichmentModal from "@/components/ProfileEnrichmentModal"
import BillSearchModal from "@/components/BillSearchModal"
import AskYourAIModal from "@/components/AskYourAIModal"
import TrendingIssues from "@/components/TrendingIssues"
import KeyboardShortcutsModal from "@/components/KeyboardShortcutsModal"
import CivicReadinessChecklist from "@/components/CivicReadinessChecklist"
import CivicLetterModal from "@/components/CivicLetterModal"
import CivicPetitionModal from "@/components/CivicPetitionModal"
import CivicAlertBanner from "@/components/CivicAlertBanner"
import CivicBillWatcher from "@/components/CivicBillWatcher"
import CivicLegislativeTracker from "@/components/CivicLegislativeTracker"
import WeatherAlerts from "@/components/WeatherAlerts"
import WeatherNow from "@/components/WeatherNow"
import CivicElectionCalendar from "@/components/CivicElectionCalendar"
import CivicChecklistWidget from "@/components/CivicChecklistWidget"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CountBadge } from "@/components/ui/count-badge"
import { Card, CardContent } from "@/components/ui/card"
import { X, Rss, Bookmark, Users, Calendar, HelpCircle, Library, Settings, LogOut, UserCircle, User, AlertTriangle, FileText, MessageCircle } from "lucide-react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import type { CivicPosition, IssueReport } from "@shared/schema"
import { InterfaceLanguageProvider, homeText } from "@/lib/interface-language"
import { introItem, playIntro } from "@/lib/page-motion"
import { HomeViewTabs, useHomeView } from "@/components/home/HomeViews"

// Several hundred civic tools, loaded when the reader opens Explore.
const DashboardExplore = lazy(() => import("@/components/DashboardExplore"))

interface Article {
  id: string
  title: string
  summary: string
  source: string
  publishedAt: Date
  url: string
  matchedInterests?: string[]
  eventDate?: Date
}

const STATE_ABBREVIATIONS: Record<string, string> = {
  PR: "Puerto Rico",
  NY: "New York",
  CA: "California",
  TX: "Texas",
  FL: "Florida",
  IL: "Illinois",
  PA: "Pennsylvania",
  OH: "Ohio",
  GA: "Georgia",
  NC: "North Carolina",
  MI: "Michigan",
  NJ: "New Jersey",
  VA: "Virginia",
  WA: "Washington",
  AZ: "Arizona",
  MA: "Massachusetts",
  TN: "Tennessee",
  IN: "Indiana",
  MO: "Missouri",
  MD: "Maryland",
  WI: "Wisconsin",
  CO: "Colorado",
  MN: "Minnesota",
  SC: "South Carolina",
  AL: "Alabama",
  LA: "Louisiana",
  KY: "Kentucky",
  OR: "Oregon",
  CT: "Connecticut",
  OK: "Oklahoma",
  UT: "Utah",
  NV: "Nevada",
  AR: "Arkansas",
  MS: "Mississippi",
  KS: "Kansas",
  NM: "New Mexico",
  NE: "Nebraska",
  WV: "West Virginia",
  ID: "Idaho",
  HI: "Hawaii",
  NH: "New Hampshire",
  ME: "Maine",
  MT: "Montana",
  RI: "Rhode Island",
  DE: "Delaware",
  SD: "South Dakota",
  ND: "North Dakota",
  AK: "Alaska",
  DC: "District of Columbia",
  VT: "Vermont",
  WY: "Wyoming",
  GU: "Guam",
  VI: "United States Virgin Islands",
  AS: "American Samoa",
  MP: "Northern Mariana Islands",
}

function normalizeState(raw: string): string {
  const trimmed = raw.trim()
  return STATE_ABBREVIATIONS[trimmed.toUpperCase()] ?? trimmed
}

function getUserLocation(location?: string): { city: string; state: string } | undefined {
  const trimmed = location?.trim()
  if (!trimmed) return undefined
  const [city, ...stateParts] = trimmed.split(",")
  const state = stateParts.join(",").trim()
  return { city: city.trim(), state: state ? normalizeState(state) : "" }
}

export default function Dashboard() {
  const [dashboardSection, setDashboardSection] = useState<"news" | "actions" | "explore">("news")
  const [isToolboxExpanded, setIsToolboxExpanded] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [, setLocation] = useLocation()
  const { user: clerkUser, isLoaded: authLoaded } = useUser()
  const { signOut } = useClerk()
  const authUser = clerkUser ? { id: clerkUser.externalId ?? clerkUser.id } : null
  useEffect(() => {
    if (!authUser?.id) {
      setSidebarOpen(true)
      return
    }
    try {
      setSidebarOpen(localStorage.getItem(`citizai:sidebar:${encodeURIComponent(authUser.id)}`) !== "collapsed")
    } catch {
      setSidebarOpen(true)
    }
  }, [authUser?.id])
  const displayEmail = clerkUser?.primaryEmailAddress?.emailAddress || ''
  const displayName = clerkUser?.fullName || displayEmail || 'User'
  const displayFirstName = clerkUser?.firstName || displayName.split(' ')[0]
  const authLoading = !authLoaded
  const queryClient = useQueryClient()
  
  // Fetch full user profile using auth user ID
  const { data: user, isLoading: profileLoading, isFetching: profileFetching } = useQuery({
    queryKey: ['/api/user/preferences', authUser?.id],
    queryFn: async () => {
      if (!authUser?.id) return null;
      const res = await apiRequest("GET", `/api/user/preferences/${authUser.id}`);
      if (!res.ok) {
        // User might not have completed onboarding yet
        if (res.status === 404) {
          return null;
        }
        throw new Error('Failed to fetch user profile');
      }
      return res.json();
    },
    enabled: !!authUser?.id,
  });
  const interfaceLanguage = user?.language === "es" ? "es" : "en"
  const [homeView, setHomeView] = useHomeView(authUser?.id)
  // Intro plays once per visit when the signed-in home first has content.
  const hasUser = !!user
  useEffect(() => {
    if (!hasUser) return
    try {
      if (sessionStorage.getItem("citizai-home-intro")) return
      sessionStorage.setItem("citizai-home-intro", "1")
    } catch { /* Storage unavailable: still play once for this render. */ }
    playIntro()
  }, [hasUser])
  
  const loading = authLoading || profileLoading || profileFetching;
  
  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async (preferences: any) => {
      const res = await apiRequest('PUT', `/api/user/preferences/${authUser?.id}`, preferences);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/preferences', authUser?.id] });
    },
  });
  
  const updateUser = (preferences: any) => updateUserMutation.mutate(preferences);

  const { data: savedPositions } = useQuery<CivicPosition[]>({
    queryKey: ['/api/user', authUser?.id, 'positions'],
    queryFn: async () => {
      if (!authUser?.id) return []
      const res = await apiRequest("GET", `/api/user/${authUser.id}/positions`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: !!authUser?.id,
  })

  const { data: savedReports } = useQuery<IssueReport[]>({
    queryKey: ['/api/user', authUser?.id, 'reports'],
    queryFn: async () => {
      if (!authUser?.id) return []
      const res = await apiRequest("GET", `/api/user/${authUser.id}/reports`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: !!authUser?.id,
  })

  const actionsCount = (savedPositions?.length || 0) + (savedReports?.length || 0)

  const { data: savedArticlesData } = useQuery<any[]>({
    queryKey: ['/api/user', authUser?.id, 'saved-articles'],
    queryFn: async () => {
      if (!authUser?.id) return []
      const res = await apiRequest("GET", `/api/user/${authUser.id}/saved-articles`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: !!authUser?.id,
  })

  const [readLaterArticles, setReadLaterArticles] = useState<string[]>([])

  const savedArticlesCount = readLaterArticles.length
  
  const [personalizedFeed, setPersonalizedFeed] = useState<Article[]>([])
  const [discoverFeed, setDiscoverFeed] = useState<Article[]>([])
  const [isFeedLoading, setIsFeedLoading] = useState(true)
  // Federal Register documents open for comment, shown in the feed as actions.
  const commentPlace = locationJurisdiction(user?.location) ?? ""
  const { data: commentOpportunities } = useQuery<{ local: CommentOpportunity[]; national: CommentOpportunity[] }>({
    queryKey: ["/api/records/open-for-comment", commentPlace],
    queryFn: async () => {
      const res = await fetch(`/api/records/open-for-comment?place=${encodeURIComponent(commentPlace)}`)
      return res.ok ? res.json() : { local: [], national: [] }
    },
    enabled: !!user,
    staleTime: 60 * 60 * 1000,
  })
  // Upcoming public meetings in the reader's place (official calendars), shown as a card in For You.
  const { data: feedMeetings } = useQuery<FeedMeetings | { meetings: [] }>({
    queryKey: ["/api/feed/meetings", commentPlace],
    queryFn: async () => {
      const res = await fetch(`/api/feed/meetings?place=${encodeURIComponent(commentPlace)}`)
      return res.ok ? res.json() : { meetings: [] }
    },
    enabled: !!user && !!commentPlace,
    staleTime: 30 * 60 * 1000,
  })
  const meetingCards = feedMeetings && "place" in feedMeetings ? feedMeetings : null
  // "Ask my AI" on a feed card: the reader's own assistant, with the item's text they can edit first.
  const [itemQuestion, setItemQuestion] = useState<string | null>(null)
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false)
  // Other pages' header opens settings by linking to /?settings=1. Wait for the
  // profile, or the settings form opens blank and saving would erase it.
  const profileLoaded = !!user
  useEffect(() => {
    if (!profileLoaded) return
    const params = new URLSearchParams(window.location.search)
    const panel = params.get("open")
    if (params.get("settings") !== "1" && !panel) return
    if (params.get("settings") === "1") setIsPreferencesOpen(true)
    if (panel === "feeds") setIsFeedsModalOpen(true)
    if (panel === "laws") setIsBillSearchOpen(true)
    if (panel === "chat") setIsCivicChatOpen(true)
    if (panel === "menu") setIsMobileMenuOpen(true)
    params.delete("settings")
    params.delete("open")
    const query = params.toString()
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`)
  }, [profileLoaded])
  const [summaryModal, setSummaryModal] = useState({
    isOpen: false,
    article: undefined as Article | undefined,
    summary: "",
    isLoading: false
  })
  const [followedArticles, setFollowedArticles] = useState<string[]>([])
  const [isSavingReadLater, setIsSavingReadLater] = useState(false)
  const [availableSources, setAvailableSources] = useState<Array<{ id: string; name: string; description?: string }>>([])
  const [isFeedsModalOpen, setIsFeedsModalOpen] = useState(false)
  const [selectedFeedTypes, setSelectedFeedTypes] = useState<string[]>([])
  const [isFindOfficialsOpen, setIsFindOfficialsOpen] = useState(false)
  const [isVoterStatusOpen, setIsVoterStatusOpen] = useState(false)
  const [isTakePositionOpen, setIsTakePositionOpen] = useState(false)
  const [isReportIssueOpen, setIsReportIssueOpen] = useState(false)
  const [isProfileEnrichmentOpen, setIsProfileEnrichmentOpen] = useState(false)
  const [profileDismissError, setProfileDismissError] = useState(false)
  const [isBillSearchOpen, setIsBillSearchOpen] = useState(false)
  const [isCivicChatOpen, setIsCivicChatOpen] = useState(false)
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false)
  const [isFactCheckOpen, setIsFactCheckOpen] = useState(false)
  const [isLetterOpen, setIsLetterOpen] = useState(false)
  const [isPetitionOpen, setIsPetitionOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const [legislativeStatus, setLegislativeStatus] = useState<Array<{
    id: string
    name: string
    status: string
    lastUpdated: string
  }>>([])
  // Congress for everyone; a territory's own chambers only for people who live there.
  const userJurisdiction = locationJurisdiction(user?.location)
  const visibleLegislativeStatus = legislativeStatus.filter(status =>
    status.id.startsWith("us_") || (userJurisdiction != null && status.id.startsWith(`${userJurisdiction}_`)))
  const [notifications, setNotifications] = useState<Array<{
    id: string
    message: string
    timestamp: Date
    read: boolean
  }>>([])

  // Redirect to onboarding if user hasn't completed it
  useEffect(() => {
    if (!loading && authUser && user && !user.onboardingComplete) {
      setLocation('/onboarding')
    }
  }, [loading, authUser, user, setLocation])

  useEffect(() => {
    if (user) {
      // Initialize feed types from user profile.
      // null/undefined means never configured → default to all types.
      // An explicit empty array means the user intentionally deselected all → respect it.
      const ALL_FEED_TYPES = ["my-representatives", "civic-groups", "news", "government", "public-meetings", "environmental", "business-development", "advocacy"]
      const userFeedTypes = user.feedTypes != null ? user.feedTypes : ALL_FEED_TYPES
      setSelectedFeedTypes(userFeedTypes)

      loadFeeds(userFeedTypes)
      loadSources()
      loadLegislativeStatus()
      loadNotifications()
      
      // Load followed issues from user data
      if (user.followedIssues) {
        setFollowedArticles(user.followedIssues)
      }
      
      // readLaterArticles is synced from savedArticlesData query below
    }
  }, [user])

  useEffect(() => {
    if (savedArticlesData && !isSavingReadLater) {
      setReadLaterArticles(savedArticlesData.map((a: any) => a.id))
    }
  }, [savedArticlesData])

  // Global keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement).isContentEditable
      if (isInput) return
      if (e.key === "?") setIsShortcutsOpen(true)
      if (e.key === "l" || e.key === "L") setIsLetterOpen(true)
      if (e.key === "c" || e.key === "C") setIsCivicChatOpen(true)
      if (e.key === "p" || e.key === "P") setIsTakePositionOpen(true)
      if (e.key === "n" || e.key === "N") setIsPetitionOpen(true)
      if (e.key === "r" || e.key === "R") setIsReportIssueOpen(true)
      if (e.key === "s" || e.key === "S") setLocation("/saved")
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  // Stored stories show right away; checking newsrooms for new ones happens in the
  // background (it can take a while) and quietly refreshes the feed when it finds any.
  const loadFeeds = async (feedTypes?: string[], { quiet = false } = {}) => {
    if (!user?.id) return;
    
    if (!quiet) setIsFeedLoading(true);
    try {
      const activeTypes = feedTypes ?? selectedFeedTypes
      const feedTypesParam = activeTypes.length > 0 ? `&feedTypes=${activeTypes.join(",")}` : ""

      const [personalized, discover] = await Promise.allSettled([
        `/api/feed/personalized?userId=${user.id}&limit=20${feedTypesParam}`,
        `/api/feed/discover?userId=${user.id}&limit=20`,
      ].map(async (url) => {
        const response = await apiRequest("GET", url);
        const data = await response.json();
        return data.map((article: any) => ({
          ...article, publishedAt: new Date(article.publishedAt),
        }));
      }));

      if (personalized.status === "fulfilled") setPersonalizedFeed(personalized.value);
      else if (!quiet) setPersonalizedFeed([]);
      if (discover.status === "fulfilled") setDiscoverFeed(discover.value);

      if (!quiet && (personalized.status === "rejected" || discover.status === "rejected")) {
        console.error('A news feed could not be loaded:', {
          personalized: personalized.status === "rejected" ? personalized.reason : undefined,
          discover: discover.status === "rejected" ? discover.reason : undefined,
        });
        toast({
          title: "Couldn't refresh all news feeds",
          description: "Showing available articles. Please try again shortly.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error loading feeds:', error);
      if (!quiet) {
        setPersonalizedFeed([]);
        setDiscoverFeed([]);
      }
    } finally {
      if (!quiet) setIsFeedLoading(false);
    }

    if (!quiet) void refreshNewsrooms(feedTypes);
  }

  const refreshNewsrooms = async (feedTypes?: string[]) => {
    try {
      const lastFetch = sessionStorage.getItem('lastRssFetch');
      const now = Date.now();
      if (lastFetch && (now - parseInt(lastFetch)) <= 5 * 60 * 1000) return;
      sessionStorage.setItem('lastRssFetch', now.toString());
      const response = await apiRequest('POST', '/api/fetch-articles');
      const result = await response.json().catch(() => ({}));
      if (result?.articlesCreated > 0) await loadFeeds(feedTypes, { quiet: true });
    } catch (error) {
      // A source refresh failure must not hide articles already stored.
      console.error('RSS refresh failed; showing stored articles:', error);
    }
  }

  const loadSources = async () => {
    try {
      const response = await apiRequest("GET", '/api/sources');
      if (!response.ok) throw new Error(`Failed to fetch sources: ${response.status}`);
      const sources = await response.json();
      setAvailableSources(sources);
    } catch (error) {
      console.error('Error fetching sources:', error);
      setAvailableSources([]);
    }
  }

  const loadNotifications = async () => {
    if (!user) return

    try {
      const response = await apiRequest("GET", `/api/user/${user.id}/notifications`)
      if (!response.ok) {
        throw new Error(`Failed to fetch notifications: ${response.status}`)
      }
      const data = await response.json()
      setNotifications(data.map((n: any) => ({
        ...n,
        timestamp: new Date(n.createdAt || n.timestamp)
      })))
    } catch (error) {
      console.error('Error fetching notifications:', error)
      setNotifications([])
    }
  }

  const loadLegislativeStatus = async () => {
    try {
      const response = await apiRequest("GET", '/api/legislative-status');
      if (!response.ok) {
        throw new Error(`Failed to fetch legislative status: ${response.status}`);
      }
      const status = await response.json();
      setLegislativeStatus(status);
    } catch (error) {
      console.error('Error fetching legislative status:', error);
      setLegislativeStatus([]);
    }
  }

  // People who chose their own assistant get AI buttons that open it instead of ours.
  const assistant = ownAssistant(user?.aiAssistant)
  const promptOptions = { place: user?.location?.trim() || undefined, spanish: user?.language === "es", interests: user?.interests || [], about: (user as { aboutMe?: string | null } | undefined)?.aboutMe || undefined }
  const openOwnAI = assistant
    ? (request: string, mode: "answer" | "write" = "answer") => openInAssistant(assistant, civicPrompt(request, { ...promptOptions, mode }))
    : undefined
  const ownAIName = assistant ? externalAssistants[assistant].name : undefined

  const handleImpactAnalysis = async (articleId: string) => {
    // Federal Register notices open for comment get the same treatment as stories.
    const notice = [...(commentOpportunities?.local ?? []), ...(commentOpportunities?.national ?? [])].find(n => n.id === articleId)
    const article: Article | undefined = notice
      ? { id: notice.id, title: notice.title, summary: notice.summary ?? "", source: ["Federal Register", notice.issuer].filter(Boolean).join(" · "), publishedAt: new Date(), url: notice.url }
      : [...personalizedFeed, ...discoverFeed].find(a => a.id === articleId)
    if (!article || !user) return
    if (openOwnAI) {
      openOwnAI(impactRequest(article, promptOptions.spanish))
      return
    }

    setSummaryModal({
      isOpen: true,
      article,
      summary: "",
      isLoading: true
    })

    try {
      const response = await apiRequest('POST', `/api/articles/${articleId}/analyze-impact`, {
          userId: user.id,
          articleTitle: article.title,
          articleSummary: article.summary
      })

      const { analysis } = await response.json()

      setSummaryModal(prev => ({
        ...prev,
        summary: analysis,
        isLoading: false
      }))
    } catch (error) {
      console.error('Failed to analyze impact:', error)
      setSummaryModal(prev => ({
        ...prev,
        summary: "Unable to analyze impact at this time. Please try again later.",
        isLoading: false
      }))
    }
  }


  const handleReadLater = async (articleId: string) => {
    if (!user || isSavingReadLater) return
    
    setIsSavingReadLater(true)
    
    try {
      let newReadLater: string[]
      
      if (readLaterArticles.includes(articleId)) {
        newReadLater = readLaterArticles.filter(id => id !== articleId)
      } else {
        newReadLater = [...readLaterArticles, articleId]
      }
      
      // Update local state immediately for responsive UI
      setReadLaterArticles(newReadLater)
      
      // Persist to API
      const response = await apiRequest('PUT', `/api/user/${user.id}/read-later`, { articleIds: newReadLater })
      
      if (!response.ok) {
        // Revert on failure
        setReadLaterArticles(readLaterArticles)
        console.error('Failed to save read-later status')
      } else {
        queryClient.invalidateQueries({ queryKey: ['/api/user', authUser?.id, 'saved-articles'] })
      }
    } catch (error) {
      console.error('Error saving read-later:', error)
      // Revert on error
      setReadLaterArticles(readLaterArticles)
    } finally {
      setIsSavingReadLater(false)
    }
  }

  const handleFollow = async (articleId: string) => {
    if (!user) return
    
    const article = [...personalizedFeed, ...discoverFeed].find(a => a.id === articleId)
    if (!article) return

    try {
      if (followedArticles.includes(articleId)) {
        const response = await apiRequest('DELETE', `/api/user/${user.id}/follow/${articleId}`)
        if (!response.ok) throw new Error(`Failed to unfollow: ${response.status}`)
        setFollowedArticles(prev => prev.filter(id => id !== articleId))
      } else {
        const response = await apiRequest('POST', `/api/user/${user.id}/follow`, { articleId, articleTitle: article.title })
        if (!response.ok) throw new Error(`Failed to follow: ${response.status}`)
        setFollowedArticles(prev => [...prev, articleId])
      }
    } catch (error) {
      console.error('Error toggling follow:', error)
    }
  }


  const handleSavePreferences = async (preferences: any) => {
    if (!user) return
    
    try {
      const response = await apiRequest('PUT', `/api/user/preferences/${user.id}`, preferences)
      
      if (!response.ok) throw new Error(`Failed to save preferences: ${response.status}`)
      
      const updatedUser = await response.json()
      updateUser(updatedUser)
      loadFeeds()
    } catch (error) {
      console.error('Error saving preferences:', error)
    }
  }


  const handleFeedOrderChange = (feedOrder: FeedOrder) => handleSavePreferences({ feedOrder })

  const handleSaveProfileEnrichment = async (data: any) => {
    if (!user) return
    try {
      const response = await apiRequest('PUT', `/api/user/preferences/${user.id}`, data)
      if (!response.ok) throw new Error(`Failed to save profile: ${response.status}`)
      const updatedUser = await response.json()
      updateUser(updatedUser)
    } catch (error) {
      console.error('Error saving profile enrichment:', error)
    }
  }

  const handleDismissProfileEnrichment = async () => {
    setIsProfileEnrichmentOpen(false)
    if (!user) return
    const queryKey = ['/api/user/preferences', authUser?.id]
    const previousUser = queryClient.getQueryData(queryKey)
    setProfileDismissError(false)
    queryClient.setQueryData(queryKey, (current: typeof user) =>
      current ? { ...current, profileEnrichmentDismissed: true } : current
    )
    try {
      const response = await apiRequest('PUT', `/api/user/preferences/${user.id}`, { profileEnrichmentDismissed: true })
      if (!response.ok) throw new Error(`Failed to dismiss profile reminder: ${response.status}`)
      queryClient.setQueryData(queryKey, await response.json())
    } catch (error) {
      queryClient.setQueryData(queryKey, previousUser)
      setProfileDismissError(true)
      console.error('Error dismissing profile reminder:', error)
    }
  }

  const profileIsIncomplete = user && !user.profileEnrichmentDismissed && (
    !(user as any).streetAddress || !(user as any).partyAffiliation || !(user as any).voterRegistrationStatus
  )

  const handleSavedArticlesClick = () => {
    setLocation('/saved')
  }

  const handleActionsClick = () => {
    setLocation('/actions')
  }

  const handleCalendarClick = () => {
    setLocation('/calendar')
  }

  const handleHelpCenterClick = () => {
    setLocation('/help')
  }

  const handleResourcesClick = () => {
    setLocation('/resources')
  }

  const handleFeedsClick = () => {
    setIsFeedsModalOpen(true)
  }

  const handleSaveFeedTypes = async (feedTypes: string[]) => {
    setSelectedFeedTypes(feedTypes)
    if (user?.id) {
      try {
        await apiRequest('PUT', `/api/user/preferences/${user.id}`, { feedTypes })
      } catch (error) {
        console.error('Error saving feed types:', error)
      }
    }
    loadFeeds(feedTypes)
  }

  const handleNotificationClick = async (notificationId: string) => {
    if (!user) return

    try {
      // Mark notification as read
      const response = await apiRequest('POST', `/api/user/${user.id}/notifications/${notificationId}/read`)

      if (response.ok) {
        setNotifications(prev => prev.map(n => 
          n.id === notificationId ? { ...n, read: true } : n
        ))
      }
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  const handleMarkAllRead = async () => {
    if (!user) return

    try {
      const response = await apiRequest('POST', `/api/user/${user.id}/notifications/read-all`)

      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const sidebarStyle = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  }

  return (
    <div className="min-h-screen bg-background">
      <InterfaceLanguageProvider language={user?.language}>
      <SidebarProvider
        style={sidebarStyle as React.CSSProperties}
        open={sidebarOpen}
        persistState={false}
        onOpenChange={(open) => {
          setSidebarOpen(open)
          if (authUser?.id) {
            try {
              localStorage.setItem(`citizai:sidebar:${encodeURIComponent(authUser.id)}`, open ? "expanded" : "collapsed")
            } catch {
              // Sidebar remains usable when browser storage is unavailable.
            }
          }
        }}
      >
        <div className="flex min-h-screen w-full flex-col">
          <div className={`sticky top-0 z-[200] transition-shadow duration-200 ${isScrolled ? "shadow-sm" : ""}`}>
            <Header 
              onSettingsClick={() => setIsPreferencesOpen(true)}
              onSignOut={() => {
                signOut({ redirectUrl: "/" });
              }}
              onMobileMenuClick={() => setIsMobileMenuOpen(true)}
              user={user ? { 
                name: displayName,
                email: displayEmail,
                location: getUserLocation(user.location),
                occupation: (user as any).occupation || undefined,
              } : undefined}
              onLocationClick={() => setIsPreferencesOpen(true)}
              legislativeStatus={legislativeStatus}
              notifications={notifications}
              onNotificationClick={handleNotificationClick}
              onMarkAllRead={handleMarkAllRead}
            />
          </div>
          
          <div className="flex flex-1">
            {user && (
              <div className="hidden lg:block">
                <AppSidebar 
                  user={{
                    name: displayName,
                    email: displayEmail,
                  }}
                  onSavedArticlesClick={handleSavedArticlesClick}
                  savedArticlesCount={savedArticlesCount}
                  onActionsClick={handleActionsClick}
                  actionsCount={actionsCount}
                  onCalendarClick={handleCalendarClick}
                  onHelpCenterClick={handleHelpCenterClick}
                  onResourcesClick={handleResourcesClick}
                  onFeedsClick={handleFeedsClick}
                  onCivicProfileClick={() => setIsProfileEnrichmentOpen(true)}
                  onBillSearchClick={() => setIsBillSearchOpen(true)}
                  onCivicChatClick={() => setIsCivicChatOpen(true)}
                  onLocationClick={() => setIsPreferencesOpen(true)}
                />
              </div>
            )}
            
            <div className="flex min-w-0 flex-1 flex-col">
            <main ref={mainRef} className="container mx-auto w-full min-w-0 flex-1 px-3 py-4 sm:px-6 sm:py-8 max-w-4xl xl:max-w-6xl">
              {user && (
                <div className="mb-4 flex min-w-0 items-baseline gap-x-2" data-testid="home-greeting" {...introItem(0)}>
                  <h2 className="shrink-0 text-sm font-semibold sm:text-base">
                    {(() => {
                      const hour = new Date().getHours()
                      const name = displayFirstName || homeText("there", interfaceLanguage)
                      if (hour < 12) return `${homeText("greetingMorning", interfaceLanguage)}, ${name}`
                      if (hour < 17) return `${homeText("greetingAfternoon", interfaceLanguage)}, ${name}`
                      return `${homeText("greetingEvening", interfaceLanguage)}, ${name}`
                    })()}
                  </h2>
                  {user.location && (
                    <span className="truncate text-sm text-muted-foreground">
                      <span aria-hidden="true" className="mr-2">·</span>{user.location}
                    </span>
                  )}
                  {user.location && <WeatherNow language={interfaceLanguage} />}
                </div>
              )}

              {user?.location && <WeatherAlerts location={user.location} language={interfaceLanguage} />}

              <div {...introItem(1)}>
                <HomeViewTabs value={homeView} onChange={setHomeView} language={interfaceLanguage} />
              </div>

              {homeView !== "checklist" && (<>
              <div {...introItem(1)}>
              <CivicToolbox
                onFindOfficials={() => setIsFindOfficialsOpen(true)}
                onCheckVoterStatus={() => setIsVoterStatusOpen(true)}
                onTakePosition={() => setIsTakePositionOpen(true)}
                onReportIssue={() => setIsReportIssueOpen(true)}
                onSearchBills={() => setIsBillSearchOpen(true)}
                onOpenChat={() => setIsCivicChatOpen(true)}
                onWriteLetter={() => setIsLetterOpen(true)}
                onStartPetition={() => setIsPetitionOpen(true)}
                userLanguage={user?.language || undefined}
                openOwnAI={openOwnAI}
                ownAIName={ownAIName}
              />
              </div>

              </>)}

              {homeView === "feed" && (<>
              <div {...introItem(2)}>
              <FeedTabs
                personalizedFeed={personalizedFeed}
                discoverFeed={discoverFeed}
                onSummarize={handleImpactAnalysis}
                userLocation={user?.location}
                onReadLater={handleReadLater}
                onFollow={handleFollow}
                readLaterArticles={readLaterArticles}
                followedArticles={followedArticles}
                userLanguage={user?.language}
                isLoading={isFeedLoading}
                commentOpportunities={commentOpportunities}
                meetings={meetingCards}
                onAskAI={setItemQuestion}
                ownAIName={ownAIName}
                feedOrder={asFeedOrder((user as { feedOrder?: string | null } | undefined)?.feedOrder)}
                onFeedOrderChange={handleFeedOrderChange}
              />
              </div>

              </>)}

              {homeView === "dashboard" && (
                <div className="grid gap-4 md:grid-cols-2" data-testid="home-dashboard-view" {...introItem(2)}>
                  {user?.location ? (<>
                    <div className="md:col-span-2">
                      <CivicElectionCalendar location={user.location} language={user.language || "en"} />
                    </div>
                    <div className="md:col-span-2">
                      <CivicLegislativeTracker location={user.location} interests={user.interests || []} language={user.language || "en"} />
                    </div>
                  </>) : (
                    <div className="md:col-span-2 rounded-lg border p-5">
                      <p className="mb-3 text-sm text-muted-foreground">
                        {interfaceLanguage === "es"
                          ? "Añade tu ubicación para ver el calendario electoral y proyectos de ley locales."
                          : "Add your location to see the election calendar and local bills."}
                      </p>
                      <Button variant="outline" onClick={() => setIsPreferencesOpen(true)}>
                        {interfaceLanguage === "es" ? "Añadir ubicación" : "Add location"}
                      </Button>
                    </div>
                  )}
                  <div className="md:col-span-2"><CivicBillWatcher /></div>
                </div>
              )}

              {homeView === "checklist" && (
                <div className="grid gap-4 md:grid-cols-2" data-testid="home-checklist-view" {...introItem(2)}>
                  <CivicReadinessChecklist
                    positions={savedPositions?.length ?? 0}
                    reports={savedReports?.length ?? 0}
                    following={followedArticles.length}
                    hasLocation={!!user?.location}
                    hasInterests={(user?.interests?.length ?? 0) > 0}
                    hasVoterStatus={!!(user as any)?.voterRegistrationStatus}
                    onAction={(id) => {
                      // Location and topics live in Settings; voter details in the civic profile.
                      if (id === "location" || id === "interests") setIsPreferencesOpen(true)
                      if (id === "voter") setIsProfileEnrichmentOpen(true)
                      if (id === "position") setIsTakePositionOpen(true)
                      if (id === "report") setIsReportIssueOpen(true)
                    }}
                  />
                  <CivicChecklistWidget />
                </div>
              )}

              {/* Legacy dashboard home archive: retained verbatim but intentionally never mounted. */}
              {false && (
              <div>
              {/* Welcome greeting */}
              {user && (
                <div className="mb-4">
                  <h2 className="text-xl font-semibold">
                    {(() => {
                      const hour = new Date().getHours()
                      const name = displayFirstName || "there"
                      if (hour < 12) return `Good morning, ${name}`
                      if (hour < 17) return `Good afternoon, ${name}`
                      return `Good evening, ${name}`
                    })()}
                  </h2>
                  {user.location && (
                    <p className="text-sm text-muted-foreground mt-0.5">{user.location}</p>
                  )}
                </div>
              )}
              {user && !user.location?.trim() && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-md border bg-card px-4 py-3">
                  <p className="text-sm text-muted-foreground">Add your location to see local resources</p>
                  <Button variant="outline" size="sm" onClick={() => setIsPreferencesOpen(true)}>
                    Add location
                  </Button>
                </div>
              )}

              {profileIsIncomplete && (
                <div className="mb-4 flex items-center justify-between gap-3 rounded-md border bg-card px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Complete your civic profile</p>
                      <p className="text-xs text-muted-foreground">
                        Add your address, party affiliation, and voter registration to get the most out of Citizai.
                      </p>
                      {profileDismissError && (
                        <p role="alert" className="mt-1 text-xs text-destructive">
                          Couldn't dismiss this reminder. Please try again.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button size="sm" onClick={() => setIsProfileEnrichmentOpen(true)} data-testid="button-open-profile-enrichment">
                      Get started
                    </Button>
                    <Button size="icon" variant="ghost" aria-label="Dismiss profile reminder" onClick={handleDismissProfileEnrichment} data-testid="button-dismiss-profile-enrichment">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
              {/* Expiry reminder cards */}
              {(() => {
                const reminders: { label: string; days: number; action: string; icon: typeof AlertTriangle }[] = []
                const today = new Date()
                const dlExpiry = (user as any)?.driversLicenseExpiry
                const vrExpiry = (user as any)?.voterRegistrationExpiry
                if (dlExpiry) {
                  const d = new Date(dlExpiry)
                  const daysLeft = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
                  if (daysLeft >= 0 && daysLeft <= 90) reminders.push({ label: "Driver's license", days: daysLeft, action: "Renew at your local DMV", icon: AlertTriangle })
                }
                if (vrExpiry) {
                  const d = new Date(vrExpiry)
                  const daysLeft = Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
                  if (daysLeft >= 0 && daysLeft <= 90) reminders.push({ label: "Voter registration", days: daysLeft, action: "Re-register at vote.gov", icon: AlertTriangle })
                }
                if (reminders.length === 0) return null
                return (
                  <div className="space-y-2 mb-4">
                    {reminders.map((r, i) => (
                      <Card key={i} className="border-yellow-200 bg-yellow-50 dark:bg-yellow-950/40 dark:border-yellow-800">
                        <CardContent className="pt-3 pb-3">
                          <div className="flex items-center gap-3">
                            <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium">{r.label} expires in {r.days} day{r.days !== 1 ? "s" : ""}</p>
                              <p className="text-xs text-muted-foreground">{r.action}</p>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setIsProfileEnrichmentOpen(true)}
                              className="shrink-0 text-xs"
                              data-testid={`button-reminder-${i}`}
                            >
                              Update
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )
              })()}

              <CivicAlertBanner compact={dashboardSection === "news"} />

              <div className="mb-3" data-testid="dashboard-toolbox">
                <div className="flex items-center justify-between gap-3 rounded-md border bg-card px-4 py-2">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                    Civic action center
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-expanded={isToolboxExpanded}
                    onClick={() => setIsToolboxExpanded(open => !open)}
                    data-testid="button-toggle-toolbox"
                  >
                    {isToolboxExpanded ? "Hide tools" : "Open tools"}
                  </Button>
                </div>
                {isToolboxExpanded && (
                  <div className="mt-3">
                    <CivicToolbox
                      onFindOfficials={() => setIsFindOfficialsOpen(true)}
                      onCheckVoterStatus={() => setIsVoterStatusOpen(true)}
                      onTakePosition={() => setIsTakePositionOpen(true)}
                      onReportIssue={() => setIsReportIssueOpen(true)}
                      onSearchBills={() => setIsBillSearchOpen(true)}
                      onOpenChat={() => setIsCivicChatOpen(true)}
                      onFactCheck={() => setIsFactCheckOpen(true)}
                      onWriteLetter={() => setIsLetterOpen(true)}
                      onStartPetition={() => setIsPetitionOpen(true)}
                      userLanguage={user?.language || undefined}
                      openOwnAI={openOwnAI}
                      ownAIName={ownAIName}
                    />
                  </div>
                )}
              </div>

              <nav aria-label="Dashboard sections" className={`sticky z-20 mb-5 flex gap-2 overflow-x-auto rounded-lg border bg-background/95 p-2 backdrop-blur-sm ${isToolboxExpanded ? "top-44" : "top-16 sm:top-[72px]"}`}>
                {([
                  { id: "news", label: "News for you" },
                  { id: "actions", label: "Take action" },
                  { id: "explore", label: "Explore resources" },
                ] as const).map(({ id, label }) => (
                  <Button
                    key={id}
                    type="button"
                    size="sm"
                    variant={dashboardSection === id ? "default" : "ghost"}
                    aria-pressed={dashboardSection === id}
                    className="shrink-0"
                    onClick={() => {
                      setDashboardSection(id)
                      mainRef.current?.scrollTo({ top: 0, behavior: "smooth" })
                      window.scrollTo({ top: 0, behavior: "smooth" })
                    }}
                    data-testid={`dashboard-section-${id}`}
                  >
                    {label}
                  </Button>
                ))}
              </nav>

              {dashboardSection === "actions" && (
                <>
                  {user && (
                    <div className="grid grid-cols-4 gap-2 mb-4" data-testid="civic-stats-bar">
                      {[
                        { label: "Positions", value: savedPositions?.length ?? 0, onClick: handleActionsClick },
                        { label: "Reports", value: savedReports?.length ?? 0, onClick: handleActionsClick },
                        { label: "Saved", value: savedArticlesCount, onClick: handleSavedArticlesClick },
                        { label: "Following", value: followedArticles.length, onClick: undefined },
                      ].map(({ label, value, onClick }) => (
                        <button
                          key={label}
                          onClick={onClick}
                          className={[
                            "flex flex-col items-center justify-center py-2 rounded-md bg-muted/40 border",
                            onClick ? "hover-elevate cursor-pointer" : "cursor-default",
                          ].join(" ")}
                        >
                          <span className="text-lg font-bold leading-none">{value}</span>
                          <span className="text-xs text-muted-foreground mt-1">{label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <CivicReadinessChecklist
                    positions={savedPositions?.length ?? 0}
                    reports={savedReports?.length ?? 0}
                    following={followedArticles.length}
                    hasLocation={!!user?.location}
                    hasInterests={(user?.interests?.length ?? 0) > 0}
                    hasVoterStatus={!!(user as any)?.voterRegistrationStatus}
                    onAction={(id) => {
                      // Location and topics live in Settings; voter details in the civic profile.
                      if (id === "location" || id === "interests") setIsPreferencesOpen(true)
                      if (id === "voter") setIsProfileEnrichmentOpen(true)
                      if (id === "position") setIsTakePositionOpen(true)
                      if (id === "report") setIsReportIssueOpen(true)
                    }}
                  />
                </>
              )}

              {dashboardSection === "explore" && (
                <Suspense fallback={<div className="h-64 animate-pulse rounded-md bg-muted" role="status" aria-label="Loading civic resources" />}>
                  <DashboardExplore
                    user={user}
                    authUserId={authUser?.id}
                    onAddLocation={() => setIsPreferencesOpen(true)}
                    savedArticlesCount={savedArticlesCount}
                    savedPositions={savedPositions}
                    savedReports={savedReports}
                    followedArticles={followedArticles}
                  />
                </Suspense>
              )}

              {dashboardSection === "news" && (
                <div className="space-y-4">
                  <FeedTabs
                    personalizedFeed={personalizedFeed}
                    discoverFeed={discoverFeed}
                    onSummarize={handleImpactAnalysis}
                    onReadLater={handleReadLater}
                    onFollow={handleFollow}
                    readLaterArticles={readLaterArticles}
                    followedArticles={followedArticles}
                    userLanguage={user?.language}
                    isLoading={isFeedLoading}
                    commentOpportunities={commentOpportunities}
                    meetings={meetingCards}
                    onAskAI={setItemQuestion}
                    ownAIName={ownAIName}
                    feedOrder={asFeedOrder((user as { feedOrder?: string | null } | undefined)?.feedOrder)}
                    onFeedOrderChange={handleFeedOrderChange}
                    selectedFeedTypes={selectedFeedTypes}
                    onToggleFeedType={(typeId) => {
                      const next = selectedFeedTypes.includes(typeId)
                        ? selectedFeedTypes.filter(t => t !== typeId)
                        : [...selectedFeedTypes, typeId]
                      handleSaveFeedTypes(next)
                    }}
                    onOpenFeedsModal={() => setIsFeedsModalOpen(true)}
                  />
                  <TrendingIssues
                    onKeywordClick={(kw) => {
                      const searchInput = document.querySelector<HTMLInputElement>('[data-testid="input-feed-search"]')
                      if (searchInput) {
                        searchInput.value = kw
                        searchInput.dispatchEvent(new Event("input", { bubbles: true }))
                        searchInput.scrollIntoView({ behavior: "smooth", block: "center" })
                      }
                    }}
                  />
                </div>
              )}
              </div>
              )}
            </main>
            <SiteFooter signedIn />
            </div>
          </div>
        </div>
      </SidebarProvider>

      <SummaryModal
        isOpen={summaryModal.isOpen}
        onClose={() => setSummaryModal(prev => ({ ...prev, isOpen: false }))}
        article={summaryModal.article}
        summary={summaryModal.summary}
        isLoading={summaryModal.isLoading}
      />

      <ProfileEnrichmentModal
        isOpen={isProfileEnrichmentOpen}
        onClose={() => setIsProfileEnrichmentOpen(false)}
        onSave={handleSaveProfileEnrichment}
        onDismiss={handleDismissProfileEnrichment}
        existing={{
          streetAddress: (user as any)?.streetAddress || "",
          occupation: (user as any)?.occupation || "",
          partyAffiliation: (user as any)?.partyAffiliation || "",
          voterRegistrationStatus: (user as any)?.voterRegistrationStatus || "",
          voterRegistrationExpiry: (user as any)?.voterRegistrationExpiry || "",
          driversLicenseExpiry: (user as any)?.driversLicenseExpiry || "",
        }}
      />

      <PreferencesModal
        isOpen={isPreferencesOpen}
        onClose={() => setIsPreferencesOpen(false)}
        preferences={{
          language: user?.language || "en",
          location: user?.location?.trim() || "",
          interests: user?.interests || ["Technology", "Transportation", "Environment"],
          sources: user?.sources || ["city-herald", "metro-daily"],
          pushNotifications: user?.pushNotifications || false,
          aiAssistant: (user?.aiAssistant as AiAssistant | null | undefined) || "citizai",
          aboutMe: (user as { aboutMe?: string | null } | undefined)?.aboutMe || "",
          feedOrder: asFeedOrder((user as { feedOrder?: string | null } | undefined)?.feedOrder),
        }}
        availableSources={availableSources}
        onSave={handleSavePreferences}
        userId={user?.id}
        onCustomSourcesChange={() => loadFeeds()}
      />

      <FeedsModal
        isOpen={isFeedsModalOpen}
        onClose={() => setIsFeedsModalOpen(false)}
        selectedFeedTypes={selectedFeedTypes}
        onSave={handleSaveFeedTypes}
      />

      <FindOfficialsModal
        isOpen={isFindOfficialsOpen}
        onClose={() => setIsFindOfficialsOpen(false)}
        userLocation={getUserLocation(user?.location)}
        onAddLocation={() => {
          setIsFindOfficialsOpen(false)
          setIsPreferencesOpen(true)
        }}
        userId={authUser?.id}
        streetAddress={(user as any)?.streetAddress || ""}
        onEditAddress={() => {
          setIsFindOfficialsOpen(false)
          setIsProfileEnrichmentOpen(true)
        }}
      />

      <VoterStatusModal
        isOpen={isVoterStatusOpen}
        onClose={() => setIsVoterStatusOpen(false)}
        userLocation={getUserLocation(user?.location)}
      />

      <TakePositionModal
        isOpen={isTakePositionOpen}
        onClose={() => setIsTakePositionOpen(false)}
        userId={authUser?.id}
      />

      <ReportIssueModal
        isOpen={isReportIssueOpen}
        onClose={() => setIsReportIssueOpen(false)}
        userLocation={getUserLocation(user?.location)}
        userId={authUser?.id}
      />

      <BillSearchModal
        isOpen={isBillSearchOpen}
        onClose={() => setIsBillSearchOpen(false)}
        userLocation={getUserLocation(user?.location)}
      />

      <AskYourAIModal
        isOpen={isCivicChatOpen || itemQuestion !== null}
        onClose={() => { setIsCivicChatOpen(false); setItemQuestion(null) }}
        initialQuestion={itemQuestion ?? undefined}
        userLanguage={user?.language || "en"}
        userLocation={getUserLocation(user?.location)}
        interests={user?.interests || []}
        about={promptOptions.about}
        preferred={assistant}
      />

      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <CivicLetterModal
        open={isLetterOpen}
        onOpenChange={setIsLetterOpen}
        userLanguage={user?.language || undefined}
        openOwnAI={openOwnAI}
        ownAIName={ownAIName}
      />

      <CivicPetitionModal
        open={isPetitionOpen}
        onOpenChange={setIsPetitionOpen}
        userLanguage={user?.language || undefined}
        openOwnAI={openOwnAI}
        ownAIName={ownAIName}
      />

      {/* Mobile Menu Drawer */}
      <Drawer open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen} direction="right">
        <DrawerContent side="right" data-testid="drawer-mobile-menu">
          <DrawerHeader className="flex items-center justify-between border-b pb-4">
            <DrawerTitle>Menu</DrawerTitle>
            <DrawerClose asChild>
              <Button variant="ghost" size="icon" data-testid="button-close-drawer">
                <X className="h-5 w-5" />
              </Button>
            </DrawerClose>
          </DrawerHeader>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* User Info Section */}
            {user && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={clerkUser?.imageUrl} alt={displayName} />
                  <AvatarFallback data-testid="avatar-mobile-fallback" className="bg-[#0A3161]/10 text-[#0A3161] dark:bg-[#8fb0e0]/15 dark:text-[#8fb0e0]">
                    <User className="h-5 w-5" aria-hidden="true" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate" data-testid="text-mobile-user-name">{displayName}</p>
                  <p className="text-sm text-muted-foreground truncate" data-testid="text-mobile-user-email">{displayEmail}</p>
                  {user.location && (
                    <p className="text-xs text-muted-foreground truncate" data-testid="text-mobile-user-location">{user.location}</p>
                  )}
                </div>
              </div>
            )}
            
            {/* Legislative Status - for mobile */}
            {visibleLegislativeStatus.length > 0 && (
              <>
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">{homeText("legislativeStatus", interfaceLanguage)}</h3>
                  <div className="flex flex-wrap gap-3">
                    {visibleLegislativeStatus.map((status) => (
                      <a
                        key={status.id}
                        href={status.id.startsWith('us_') ? 
                          (status.id.includes('senate') ? 'https://www.senate.gov' : 'https://www.house.gov') :
                          (status.id.includes('senate') ? 'https://senado.pr.gov' : 'https://www.camara.pr.gov')
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-md bg-muted/50 hover-elevate"
                        data-testid={`mobile-link-legislative-${status.id}`}
                      >
                        <div 
                          className={`h-2.5 w-2.5 rounded-full ${
                            status.status === "In Session" ? "bg-green-500" : "bg-gray-400"
                          }`}
                        />
                        <span className="text-sm">
                          {status.id.startsWith('us_') ? homeText("unitedStatesAbbrev", interfaceLanguage) : 'PR'} {status.id.includes('senate') ? (interfaceLanguage === "es" ? "Senado" : "Senate") : (interfaceLanguage === "es" ? "Cámara" : "House")}
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Civic Tools Navigation */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">{homeText("civicTools", interfaceLanguage)}</h3>
              <div className="grid grid-cols-1 gap-2">
                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    handleFeedsClick()
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-feeds"
                >
                  <Rss className="h-5 w-5" />
                  <span>{homeText("feeds", interfaceLanguage)}</span>
                </Button>

                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    handleSavedArticlesClick()
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-saved-articles"
                >
                  <Bookmark className="h-5 w-5" />
                  <span>{homeText("savedArticles", interfaceLanguage)}</span>
                  {savedArticlesCount > 0 && (
                    <CountBadge tone="quiet" count={savedArticlesCount} className="ml-auto" data-testid="badge-saved-articles-count-mobile" />
                  )}
                </Button>

                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    handleActionsClick()
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-my-actions"
                >
                  <Users className="h-5 w-5" />
                  <span>{homeText("myActions", interfaceLanguage)}</span>
                  {actionsCount > 0 && (
                    <CountBadge tone="quiet" count={actionsCount} className="ml-auto" data-testid="badge-actions-count-mobile" />
                  )}
                </Button>

                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    handleCalendarClick()
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-calendar"
                >
                  <Calendar className="h-5 w-5" />
                  <span>{homeText("civicCalendar", interfaceLanguage)}</span>
                </Button>

                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    handleHelpCenterClick()
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-help-center"
                >
                  <HelpCircle className="h-5 w-5" />
                  <span>{homeText("helpCenter", interfaceLanguage)}</span>
                </Button>

                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    handleResourcesClick()
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-resources"
                >
                  <Library className="h-5 w-5" />
                  <span>{homeText("civicResources", interfaceLanguage)}</span>
                </Button>

                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    setIsProfileEnrichmentOpen(true)
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-civic-profile"
                >
                  <UserCircle className="h-5 w-5" />
                  <span>{homeText("civicProfile", interfaceLanguage)}</span>
                </Button>

                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    setIsBillSearchOpen(true)
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-bill-search"
                >
                  <FileText className="h-5 w-5" />
                  <span>{homeText("searchBills", interfaceLanguage)}</span>
                </Button>

                <Button
                  variant="ghost"
                  className="justify-start gap-3"
                  onClick={() => {
                    setIsCivicChatOpen(true)
                    setIsMobileMenuOpen(false)
                  }}
                  data-testid="mobile-button-civic-chat"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>{homeText("civicChat", interfaceLanguage)}</span>
                </Button>
              </div>
            </div>
            
            <Separator />
            
            {/* Settings & Sign Out */}
            <div className="space-y-2">
              <Button
                variant="ghost"
                className="w-full justify-start gap-3"
                onClick={() => {
                  setIsPreferencesOpen(true)
                  setIsMobileMenuOpen(false)
                }}
                data-testid="mobile-button-settings"
              >
                <Settings className="h-5 w-5" />
                <span>{interfaceLanguage === "es" ? "Configuración" : "Settings"}</span>
              </Button>
              
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 text-destructive hover:text-destructive"
                onClick={() => {
                  signOut({ redirectUrl: "/" })
                  setIsMobileMenuOpen(false)
                }}
                data-testid="mobile-button-sign-out"
              >
                <LogOut className="h-5 w-5" />
                <span>{interfaceLanguage === "es" ? "Cerrar sesión" : "Sign Out"}</span>
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
      </InterfaceLanguageProvider>
    </div>
  )
}
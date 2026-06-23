import { useState, useEffect, useRef } from "react"
import { useLocation } from "wouter"
import { useAuth } from "@/hooks/use-auth"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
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
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { X, Rss, Bookmark, Users, Calendar, HelpCircle, Library, Settings, LogOut, UserCircle } from "lucide-react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import type { CivicPosition, IssueReport } from "@shared/schema"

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

export default function Dashboard() {
  const [, setLocation] = useLocation()
  const { user: authUser, isLoading: authLoading, logout } = useAuth()
  const queryClient = useQueryClient()
  
  // Fetch full user profile using auth user ID
  const { data: user, isLoading: profileLoading, isFetching: profileFetching } = useQuery({
    queryKey: ['/api/user/preferences', authUser?.id],
    queryFn: async () => {
      if (!authUser?.id) return null;
      const res = await fetch(`/api/user/preferences/${authUser.id}`);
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
  
  const loading = authLoading || profileLoading || profileFetching;
  
  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async (preferences: any) => {
      const res = await fetch(`/api/user/preferences/${authUser?.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      });
      if (!res.ok) throw new Error('Failed to update preferences');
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
      const res = await fetch(`/api/user/${authUser.id}/positions`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: !!authUser?.id,
  })

  const { data: savedReports } = useQuery<IssueReport[]>({
    queryKey: ['/api/user', authUser?.id, 'reports'],
    queryFn: async () => {
      if (!authUser?.id) return []
      const res = await fetch(`/api/user/${authUser.id}/reports`)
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
      const res = await fetch(`/api/user/${authUser.id}/saved-articles`)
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
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false)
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const [legislativeStatus, setLegislativeStatus] = useState<Array<{
    id: string
    name: string
    status: string
    lastUpdated: string
  }>>([])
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

  const loadFeeds = async (feedTypes?: string[]) => {
    if (!user?.id) return;
    
    setIsFeedLoading(true);
    try {
      const lastFetch = sessionStorage.getItem('lastRssFetch');
      const now = Date.now();
      if (!lastFetch || (now - parseInt(lastFetch)) > 5 * 60 * 1000) {
        await fetch('/api/fetch-articles', { method: 'POST' });
        sessionStorage.setItem('lastRssFetch', now.toString());
      }
      
      const activeTypes = feedTypes ?? selectedFeedTypes
      const feedTypesParam = activeTypes.length > 0 ? `&feedTypes=${activeTypes.join(",")}` : ""

      const [personalizedResponse, discoverResponse] = await Promise.all([
        fetch(`/api/feed/personalized?userId=${user.id}&limit=20${feedTypesParam}`),
        fetch(`/api/feed/discover?userId=${user.id}&limit=20`)
      ]);

      if (personalizedResponse.ok) {
        const personalizedData = await personalizedResponse.json();
        setPersonalizedFeed(personalizedData.map((article: any) => ({
          ...article,
          publishedAt: new Date(article.publishedAt)
        })));
      }
      
      if (discoverResponse.ok) {
        const discoverData = await discoverResponse.json();
        setDiscoverFeed(discoverData.map((article: any) => ({
          ...article,
          publishedAt: new Date(article.publishedAt)
        })));
      }
    } catch (error) {
      console.error('Error loading feeds:', error);
      setPersonalizedFeed([]);
      setDiscoverFeed([]);
    } finally {
      setIsFeedLoading(false);
    }
  }

  const loadSources = async () => {
    try {
      const response = await fetch('/api/sources');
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
      const response = await fetch(`/api/user/${user.id}/notifications`)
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
      const response = await fetch('/api/legislative-status');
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

  const handleImpactAnalysis = async (articleId: string) => {
    const article = [...personalizedFeed, ...discoverFeed].find(a => a.id === articleId)
    if (!article || !user) return

    setSummaryModal({
      isOpen: true,
      article,
      summary: "",
      isLoading: true
    })

    try {
      const response = await fetch(`/api/articles/${articleId}/analyze-impact`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ 
          userId: user.id,
          articleTitle: article.title,
          articleSummary: article.summary
        })
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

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
      const response = await fetch(`/api/user/${user.id}/read-later`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleIds: newReadLater })
      })
      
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
        const response = await fetch(`/api/user/${user.id}/follow/${articleId}`, { method: 'DELETE' })
        if (!response.ok) throw new Error(`Failed to unfollow: ${response.status}`)
        setFollowedArticles(prev => prev.filter(id => id !== articleId))
      } else {
        const response = await fetch(`/api/user/${user.id}/follow`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ articleId, articleTitle: article.title })
        })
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
      const response = await fetch(`/api/user/preferences/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preferences),
      })
      
      if (!response.ok) throw new Error(`Failed to save preferences: ${response.status}`)
      
      const updatedUser = await response.json()
      updateUser(updatedUser)
      loadFeeds()
    } catch (error) {
      console.error('Error saving preferences:', error)
    }
  }


  const handleSaveProfileEnrichment = async (data: any) => {
    if (!user) return
    try {
      const response = await fetch(`/api/user/preferences/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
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
    try {
      await fetch(`/api/user/preferences/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileEnrichmentDismissed: true }),
      })
    } catch (_) {}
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
        const response = await fetch(`/api/user/preferences/${user.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ feedTypes })
        })
        if (!response.ok) {
          throw new Error(`Failed to save feed types: ${response.status}`)
        }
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
      const response = await fetch(`/api/user/${user.id}/notifications/${notificationId}/read`, {
        method: 'POST'
      })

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
      const response = await fetch(`/api/user/${user.id}/notifications/read-all`, {
        method: 'POST'
      })

      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })))
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
    }
  }

  useEffect(() => {
    const el = mainRef.current
    if (!el) return
    const onScroll = () => setIsScrolled(el.scrollTop > 4)
    el.addEventListener("scroll", onScroll, { passive: true })
    return () => el.removeEventListener("scroll", onScroll)
  }, [])

  const sidebarStyle = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  }

  return (
    <div className="min-h-screen bg-background">
      <SidebarProvider style={sidebarStyle as React.CSSProperties}>
        <div className="flex min-h-screen w-full flex-col">
          <div className={`sticky top-0 z-[200] transition-shadow duration-200 ${isScrolled ? "shadow-sm" : ""}`}>
            <Header 
              onSettingsClick={() => setIsPreferencesOpen(true)}
              onSignOut={() => {
                window.location.href = '/api/logout';
              }}
              onMobileMenuClick={() => setIsMobileMenuOpen(true)}
              user={user ? { 
                name: user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User', 
                email: user.email || '' 
              } : undefined}
              legislativeStatus={legislativeStatus}
              notifications={notifications}
              onNotificationClick={handleNotificationClick}
              onMarkAllRead={handleMarkAllRead}
            />
          </div>
          
          <div className="flex flex-1">
            {user && (
              <div className="hidden md:block">
                <AppSidebar 
                  user={{
                    name: user.name || user.email || 'User',
                    email: user.email,
                    location: user.location ? {
                      city: user.location.split(',')[0]?.trim() || 'San Juan',
                      state: user.location.split(',')[1]?.trim() || 'Puerto Rico'
                    } : undefined,
                    occupation: (user as any).occupation || undefined,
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
                />
              </div>
            )}
            
            <main ref={mainRef} className="flex-1 overflow-y-auto container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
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
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button size="sm" onClick={() => setIsProfileEnrichmentOpen(true)} data-testid="button-open-profile-enrichment">
                      Get started
                    </Button>
                    <Button size="icon" variant="ghost" onClick={handleDismissProfileEnrichment} data-testid="button-dismiss-profile-enrichment">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
              <CivicToolbox
                onFindOfficials={() => setIsFindOfficialsOpen(true)}
                onCheckVoterStatus={() => setIsVoterStatusOpen(true)}
                onTakePosition={() => setIsTakePositionOpen(true)}
                onReportIssue={() => setIsReportIssueOpen(true)}
                userLanguage={user?.language || undefined}
                userId={authUser?.id}
              />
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
                selectedFeedTypes={selectedFeedTypes}
                onToggleFeedType={(typeId) => {
                  const next = selectedFeedTypes.includes(typeId)
                    ? selectedFeedTypes.filter(t => t !== typeId)
                    : [...selectedFeedTypes, typeId]
                  handleSaveFeedTypes(next)
                }}
                onOpenFeedsModal={() => setIsFeedsModalOpen(true)}
              />
            </main>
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
          location: user?.location || "San Juan, Puerto Rico",
          interests: user?.interests || ["Technology", "Transportation", "Environment"],
          sources: user?.sources || ["city-herald", "metro-daily"],
          emailNotifications: user?.emailNotifications || false,
          pushNotifications: user?.pushNotifications || false
        }}
        availableSources={availableSources}
        onSave={handleSavePreferences}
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
        userLocation={user?.location ? {
          city: user.location.split(',')[0]?.trim() || 'San Juan',
          state: normalizeState(user.location.split(',')[1] || 'Puerto Rico')
        } : { city: 'San Juan', state: 'Puerto Rico' }}
        userId={authUser?.id}
      />

      <VoterStatusModal
        isOpen={isVoterStatusOpen}
        onClose={() => setIsVoterStatusOpen(false)}
        userLocation={user?.location ? {
          city: user.location.split(',')[0]?.trim() || 'San Juan',
          state: normalizeState(user.location.split(',')[1] || 'Puerto Rico')
        } : { city: 'San Juan', state: 'Puerto Rico' }}
      />

      <TakePositionModal
        isOpen={isTakePositionOpen}
        onClose={() => setIsTakePositionOpen(false)}
        userId={authUser?.id}
      />

      <ReportIssueModal
        isOpen={isReportIssueOpen}
        onClose={() => setIsReportIssueOpen(false)}
        userLocation={user?.location ? {
          city: user.location.split(',')[0]?.trim() || 'San Juan',
          state: normalizeState(user.location.split(',')[1] || 'Puerto Rico')
        } : { city: 'San Juan', state: 'Puerto Rico' }}
        userId={authUser?.id}
      />

      {/* Mobile Menu Drawer */}
      <Drawer open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen} direction="right">
        <DrawerContent className="fixed right-0 top-0 bottom-0 left-auto h-screen w-[85%] max-w-sm rounded-none" data-testid="drawer-mobile-menu">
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
                  <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${user.name || user.email || 'User'}`} alt={user.name || 'User'} />
                  <AvatarFallback data-testid="avatar-mobile-fallback">
                    {(user.name || user.email || 'U').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate" data-testid="text-mobile-user-name">{user.name || user.email || 'User'}</p>
                  <p className="text-sm text-muted-foreground truncate" data-testid="text-mobile-user-email">{user.email}</p>
                  {user.location && (
                    <p className="text-xs text-muted-foreground truncate" data-testid="text-mobile-user-location">{user.location}</p>
                  )}
                </div>
              </div>
            )}
            
            {/* Legislative Status - for mobile */}
            {legislativeStatus.length > 0 && (
              <>
                <div className="space-y-2">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Legislative status</h3>
                  <div className="flex flex-wrap gap-3">
                    {legislativeStatus.map((status) => (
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
                          {status.id.startsWith('us_') ? 'US' : 'PR'} {status.id.includes('senate') ? 'Senate' : 'House'}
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
              <h3 className="font-semibold text-lg">Civic tools</h3>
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
                  <span>Feeds</span>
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
                  <span>Saved articles</span>
                  {savedArticlesCount > 0 && (
                    <Badge className="ml-auto no-default-active-elevate" data-testid="badge-saved-articles-count-mobile">
                      {savedArticlesCount}
                    </Badge>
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
                  <span>My actions</span>
                  {actionsCount > 0 && (
                    <Badge className="ml-auto no-default-active-elevate" data-testid="badge-actions-count-mobile">
                      {actionsCount}
                    </Badge>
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
                  <span>Civic calendar</span>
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
                  <span>Help center</span>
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
                  <span>Civic resources</span>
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
                  <span>Civic profile</span>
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
                <span>Settings</span>
              </Button>
              
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 text-destructive hover:text-destructive"
                onClick={() => {
                  logout()
                  setIsMobileMenuOpen(false)
                }}
                data-testid="mobile-button-sign-out"
              >
                <LogOut className="h-5 w-5" />
                <span>Sign Out</span>
              </Button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  )
}
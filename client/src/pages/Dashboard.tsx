import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import { useUser } from "@/contexts/UserContext"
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

export default function Dashboard() {
  const [, setLocation] = useLocation()
  const { user, loading, updateUser } = useUser()
  const [personalizedFeed, setPersonalizedFeed] = useState<Article[]>([])
  const [discoverFeed, setDiscoverFeed] = useState<Article[]>([])
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false)
  const [summaryModal, setSummaryModal] = useState({
    isOpen: false,
    article: undefined as Article | undefined,
    summary: "",
    isLoading: false
  })
  const [readLaterArticles, setReadLaterArticles] = useState<string[]>([])
  const [followedArticles, setFollowedArticles] = useState<string[]>([])
  const [availableSources, setAvailableSources] = useState<Array<{ id: string; name: string; description?: string }>>([])
  const [isFeedsModalOpen, setIsFeedsModalOpen] = useState(false)
  const [selectedFeedTypes, setSelectedFeedTypes] = useState<string[]>(["news", "civic-groups"])
  const [isFindOfficialsOpen, setIsFindOfficialsOpen] = useState(false)
  const [isVoterStatusOpen, setIsVoterStatusOpen] = useState(false)
  const [isTakePositionOpen, setIsTakePositionOpen] = useState(false)
  const [isReportIssueOpen, setIsReportIssueOpen] = useState(false)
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

  // Redirect to login if not authenticated (only after loading completes)
  useEffect(() => {
    if (!loading && !user) {
      setLocation('/login')
    }
  }, [loading, user, setLocation])

  useEffect(() => {
    if (user) {
      loadFeeds()
      loadSources()
      loadLegislativeStatus()
      loadNotifications()
      
      // Load followed issues from user data
      if (user.followedIssues) {
        setFollowedArticles(user.followedIssues)
      }
    }
  }, [user])

  const loadFeeds = async () => {
    // TODO: Replace with actual API calls
    // await fetch('/api/feed/personalized')
    // await fetch('/api/feed/discover')
    
    const mockPersonalizedFeed = [
      {
        id: "1",
        title: "New Public Transit Routes Announced for East Bay",
        summary: "The regional transit authority announced three new bus routes connecting underserved neighborhoods to major employment centers, improving access for over 15,000 residents.",
        source: "Metro Daily",
        publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        url: "https://example.com/transit-routes",
        matchedInterests: ["Transportation"]
      },
      {
        id: "2",
        title: "City Council Approves Green Building Standards",
        summary: "New sustainability requirements for commercial construction will reduce carbon emissions by an estimated 30% over the next decade, setting a precedent for environmental policy.",
        source: "Civic Times",
        publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000), 
        url: "https://example.com/green-building",
        matchedInterests: ["Environment", "Technology"]
      },
      {
        id: "3",
        title: "Local Tech Companies Partner with Schools",
        summary: "Five major tech firms announced a $10 million initiative to provide coding education and career mentorship programs across 20 public schools in the district.",
        source: "City Herald",
        publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
        url: "https://example.com/tech-schools",
        matchedInterests: ["Technology"]
      }
    ]

    const mockDiscoverFeed = [
      {
        id: "4",
        title: "Budget Hearing Scheduled for Community Center Renovations",
        summary: "Public input sought on proposed $1.2 million renovations to three community centers, including accessibility improvements and new recreational facilities.",
        source: "Public Voice",
        publishedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
        url: "https://example.com/budget-hearing",
        eventDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000) // 3 days from now
      },
      {
        id: "5",
        title: "Local Artist Collective Receives Cultural Arts Grant",
        summary: "The downtown arts district will see new murals and public installations thanks to a $500,000 state grant supporting local creative communities.",
        source: "Government Gazette",
        publishedAt: new Date(Date.now() - 8 * 60 * 60 * 1000),
        url: "https://example.com/arts-grant"
      }
    ]

    setPersonalizedFeed(mockPersonalizedFeed)
    setDiscoverFeed(mockDiscoverFeed)
  }

  const loadSources = async () => {
    try {
      console.log('Fetching sources from Google Sheets...')
      const response = await fetch('/api/sources');
      if (!response.ok) {
        throw new Error(`Failed to fetch sources: ${response.status}`);
      }
      const sources = await response.json();
      console.log('Sources fetched successfully:', sources);
      setAvailableSources(sources);
    } catch (error) {
      console.error('Error fetching sources:', error);
      // Fallback to empty array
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
        timestamp: new Date(n.timestamp)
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


  const handleReadLater = (articleId: string) => {
    if (readLaterArticles.includes(articleId)) {
      // Remove from read later
      setReadLaterArticles(prev => prev.filter(id => id !== articleId))
      console.log(`Removed article ${articleId} from read later`)
    } else {
      // Add to read later
      setReadLaterArticles(prev => [...prev, articleId])
      console.log(`Added article ${articleId} to read later`)
    }
    
    // TODO: Persist to localStorage or user account
    // localStorage.setItem('citizai-read-later', JSON.stringify(readLaterArticles))
  }

  const handleFollow = async (articleId: string) => {
    if (!user) return
    
    const article = [...personalizedFeed, ...discoverFeed].find(a => a.id === articleId)
    if (!article) return

    try {
      if (followedArticles.includes(articleId)) {
        // Unfollow
        const response = await fetch(`/api/user/${user.id}/follow/${articleId}`, {
          method: 'DELETE'
        })
        
        if (!response.ok) {
          throw new Error(`Failed to unfollow: ${response.status}`)
        }
        
        const updatedUser = await response.json()
        
        // Update localStorage with the updated user data
        localStorage.setItem('user', JSON.stringify(updatedUser))
        
        setFollowedArticles(prev => prev.filter(id => id !== articleId))
        console.log(`Unfollowed article ${articleId}`)
      } else {
        // Follow
        const response = await fetch(`/api/user/${user.id}/follow`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            articleId,
            articleTitle: article.title
          })
        })
        
        if (!response.ok) {
          throw new Error(`Failed to follow: ${response.status}`)
        }
        
        const updatedUser = await response.json()
        
        // Update localStorage with the updated user data
        localStorage.setItem('user', JSON.stringify(updatedUser))
        
        setFollowedArticles(prev => [...prev, articleId])
        console.log(`Following article ${articleId}`)
      }
    } catch (error) {
      console.error('Error toggling follow:', error)
    }
  }


  const handleSavePreferences = async (preferences: any) => {
    console.log('Saving preferences:', preferences)
    
    if (!user) {
      console.error('No user found for saving preferences')
      return
    }
    
    try {
      const response = await fetch(`/api/user/preferences/${user.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preferences),
      })
      
      if (!response.ok) {
        throw new Error(`Failed to save preferences: ${response.status}`)
      }
      
      const updatedUser = await response.json()
      console.log('Preferences saved successfully:', updatedUser)
      
      // Update user state to trigger re-render with new language
      updateUser(updatedUser)
      
      // Refresh the feeds with new preferences
      loadFeeds()
    } catch (error) {
      console.error('Error saving preferences:', error)
      // Show error to user (you might want to add toast notification)
    }
  }


  const handleSavedArticlesClick = () => {
    console.log('Navigate to saved articles')
    // TODO: Navigate to saved articles page
  }

  const handleActionsClick = () => {
    console.log('Navigate to user actions')
    // TODO: Navigate to user actions page
  }

  const handleCalendarClick = () => {
    console.log('Navigate to civic calendar')
    // TODO: Navigate to civic calendar
  }

  const handleHelpCenterClick = () => {
    console.log('Navigate to help center')
    // TODO: Navigate to help center
  }

  const handleResourcesClick = () => {
    console.log('Navigate to civic resources')
    // TODO: Navigate to civic resources
  }

  const handleFeedsClick = () => {
    setIsFeedsModalOpen(true)
  }

  const handleSaveFeedTypes = async (feedTypes: string[]) => {
    console.log('Saving feed types:', feedTypes)
    setSelectedFeedTypes(feedTypes)
    // TODO: Save to API and refresh feeds based on selection
    loadFeeds()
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

  const sidebarStyle = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  }

  return (
    <div className="min-h-screen bg-background">
      <SidebarProvider style={sidebarStyle as React.CSSProperties}>
        <div className="flex min-h-screen w-full flex-col">
          <div className="sticky top-0 z-[200]">
            <Header 
              onSettingsClick={() => setIsPreferencesOpen(true)}
              onSignOut={() => {
                // TODO: Implement actual sign out logic
                console.log('User signed out')
                // For now, just redirect to login page or reload
                window.location.reload()
              }}
              user={user ? { name: user.name, email: user.email } : undefined}
              legislativeStatus={legislativeStatus}
              notifications={notifications}
              onNotificationClick={handleNotificationClick}
              onMarkAllRead={handleMarkAllRead}
            />
          </div>
          
          <div className="flex flex-1">
            {user && (
              <AppSidebar 
                user={{
                  name: user.name,
                  email: user.email,
                  location: user.location ? {
                    city: user.location.split(',')[0] || 'San Juan',
                    state: user.location.split(',')[1]?.trim() || 'Puerto Rico'
                  } : undefined,
                  occupation: (user as any).occupation || undefined,
                  districts: {
                    house: "At-Large",
                    senate: "At-Large", 
                    localHouse: "1",
                    localSenate: "1"
                  }
                }}
                onSavedArticlesClick={handleSavedArticlesClick}
                onActionsClick={handleActionsClick}
                onCalendarClick={handleCalendarClick}
                onHelpCenterClick={handleHelpCenterClick}
                onResourcesClick={handleResourcesClick}
                onFeedsClick={handleFeedsClick}
              />
            )}
            
            <main className="flex-1 overflow-y-auto container mx-auto px-6 py-8 max-w-4xl">
              <CivicToolbox
                onFindOfficials={() => setIsFindOfficialsOpen(true)}
                onCheckVoterStatus={() => setIsVoterStatusOpen(true)}
                onTakePosition={() => setIsTakePositionOpen(true)}
                onReportIssue={() => setIsReportIssueOpen(true)}
                userLanguage={user?.language}
              />
              <FeedTabs
                personalizedFeed={personalizedFeed}
                discoverFeed={discoverFeed}
                onSummarize={handleImpactAnalysis}
                onReadLater={handleReadLater}
                onFollow={handleFollow}
                readLaterArticles={readLaterArticles}
                followedArticles={followedArticles}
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
          city: user.location.split(',')[0] || 'San Juan',
          state: user.location.split(',')[1]?.trim() || 'Puerto Rico'
        } : { city: 'San Juan', state: 'Puerto Rico' }}
      />

      <VoterStatusModal
        isOpen={isVoterStatusOpen}
        onClose={() => setIsVoterStatusOpen(false)}
        userLocation={user?.location ? {
          city: user.location.split(',')[0] || 'San Juan',
          state: user.location.split(',')[1]?.trim() || 'Puerto Rico'
        } : { city: 'San Juan', state: 'Puerto Rico' }}
      />

      <TakePositionModal
        isOpen={isTakePositionOpen}
        onClose={() => setIsTakePositionOpen(false)}
        onSavePosition={(position) => {
          console.log('Position saved:', position)
          // TODO: Save position to user profile/database
        }}
      />

      <ReportIssueModal
        isOpen={isReportIssueOpen}
        onClose={() => setIsReportIssueOpen(false)}
        userLocation={user?.location ? {
          city: user.location.split(',')[0] || 'San Juan',
          state: user.location.split(',')[1]?.trim() || 'Puerto Rico'
        } : { city: 'San Juan', state: 'Puerto Rico' }}
      />
    </div>
  )
}
import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import Header from "@/components/Header"
import FeedTabs from "@/components/FeedTabs"
import SummaryModal from "@/components/SummaryModal"
import PreferencesModal from "@/components/PreferencesModal"

interface Article {
  id: string
  title: string
  summary: string
  source: string
  publishedAt: Date
  url: string
  matchedInterests?: string[]
}

export default function Dashboard() {
  const [, setLocation] = useLocation()
  const [personalizedFeed, setPersonalizedFeed] = useState<Article[]>([])
  const [discoverFeed, setDiscoverFeed] = useState<Article[]>([])
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false)
  const [summaryModal, setSummaryModal] = useState({
    isOpen: false,
    article: undefined as Article | undefined,
    summary: "",
    isLoading: false
  })
  const [userPreferences, setUserPreferences] = useState({
    location: "San Francisco, CA",
    interests: ["Technology", "Transportation", "Environment"],
    sources: ["city-herald", "metro-daily"]
  })
  const [availableSources, setAvailableSources] = useState<Array<{ id: string; name: string; description?: string }>>([])

  // Mock user data - TODO: get from auth context
  const user = {
    name: "Alex Johnson",
    email: "alex@example.com", 
    avatar: "https://i.pravatar.cc/150?seed=alex"
  }

  useEffect(() => {
    // TODO: Check if user is authenticated, redirect to /login if not
    
    // TODO: Fetch feeds from API
    loadFeeds()
    loadSources()
  }, [])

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
        url: "https://example.com/budget-hearing"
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

  const loadSources = () => {
    // TODO: Fetch from /api/sources
    const mockSources = [
      {
        id: "city-herald",
        name: "City Herald",
        description: "Local government news and city council updates"
      },
      {
        id: "metro-daily",
        name: "Metro Daily",
        description: "Regional news covering the metropolitan area"
      },
      {
        id: "civic-times", 
        name: "Civic Times",
        description: "In-depth coverage of civic issues and community initiatives"
      },
      {
        id: "public-voice",
        name: "Public Voice",
        description: "Community-focused journalism and local event coverage"
      },
      {
        id: "government-gazette",
        name: "Government Gazette",
        description: "Official government announcements and policy updates"
      }
    ]
    
    setAvailableSources(mockSources)
  }

  const handleSummarize = async (articleId: string) => {
    const article = [...personalizedFeed, ...discoverFeed].find(a => a.id === articleId)
    if (!article) return

    setSummaryModal({
      isOpen: true,
      article,
      summary: "",
      isLoading: true
    })

    try {
      // TODO: Call /api/summarize endpoint
      // const response = await fetch('/api/summarize', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ text: article.summary })
      // })
      // const { summary } = await response.json()

      // Simulate API delay and mock response
      await new Promise(resolve => setTimeout(resolve, 2000))
      const mockSummary = `Key points from "${article.title}": ${article.summary.split('.')[0]}. This development is significant for the local community and represents ongoing efforts to improve civic infrastructure and services.`

      setSummaryModal(prev => ({
        ...prev,
        summary: mockSummary,
        isLoading: false
      }))
    } catch (error) {
      console.error('Failed to generate summary:', error)
      setSummaryModal(prev => ({
        ...prev,
        summary: "Unable to generate summary at this time.",
        isLoading: false
      }))
    }
  }

  const handleSavePreferences = async (preferences: any) => {
    console.log('Saving preferences:', preferences)
    
    // TODO: Save to /api/user/preferences
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    setUserPreferences(preferences)
    
    // TODO: Refresh personalized feed with new preferences
    loadFeeds()
  }

  const handleLogout = () => {
    // TODO: Implement logout with Supabase
    console.log('Logging out')
    setLocation('/login')
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        user={user}
        onSettingsClick={() => setIsPreferencesOpen(true)}
        onLogoutClick={handleLogout}
      />
      
      <main className="container mx-auto px-6 py-8 max-w-4xl">
        <FeedTabs
          personalizedFeed={personalizedFeed}
          discoverFeed={discoverFeed}
          onSummarize={handleSummarize}
        />
      </main>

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
        preferences={userPreferences}
        availableSources={availableSources}
        onSave={handleSavePreferences}
      />
    </div>
  )
}
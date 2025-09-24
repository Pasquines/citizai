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

  const handleImpactAnalysis = async (articleId: string) => {
    const article = [...personalizedFeed, ...discoverFeed].find(a => a.id === articleId)
    if (!article) return

    setSummaryModal({
      isOpen: true,
      article,
      summary: "",
      isLoading: true
    })

    try {
      // TODO: Call /api/analyze-impact endpoint with user preferences
      // const response = await fetch('/api/analyze-impact', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ 
      //     articleId: article.id, 
      //     userPreferences: userPreferences 
      //   })
      // })
      // const { impact } = await response.json()

      // Simulate API delay and mock personalized response
      await new Promise(resolve => setTimeout(resolve, 2500))
      
      const mockImpactAnalysis = generatePersonalizedImpact(article, userPreferences)

      setSummaryModal(prev => ({
        ...prev,
        summary: mockImpactAnalysis,
        isLoading: false
      }))
    } catch (error) {
      console.error('Failed to analyze impact:', error)
      setSummaryModal(prev => ({
        ...prev,
        summary: "Unable to analyze impact at this time.",
        isLoading: false
      }))
    }
  }

  const generatePersonalizedImpact = (article: Article, preferences: any) => {
    const { location, interests } = preferences
    const matchedInterests = article.matchedInterests || []
    
    let impact = `**Based on your location (${location}) and interests:**\n\n`
    
    if (matchedInterests.length > 0) {
      impact += `🎯 **Direct relevance**: This relates to your interests in ${matchedInterests.join(", ")}.\n\n`
    }
    
    // Generate location-specific impact
    if (location.includes("San Francisco")) {
      impact += `🏙️ **Local impact**: As a San Francisco resident, `
      if (article.title.includes("Transit")) {
        impact += `these new transit routes could improve your daily commute and provide better access to employment opportunities across the Bay Area.`
      } else if (article.title.includes("Green Building")) {
        impact += `these green building standards will likely influence development in your neighborhood, potentially improving air quality and reducing noise from construction.`
      } else if (article.title.includes("Tech")) {
        impact += `this tech-education partnership could benefit local schools and create more skilled workforce opportunities in your area.`
      } else {
        impact += `this civic development may directly affect your community services and local governance.`
      }
    }
    
    impact += `\n\n💡 **What you can do**: Consider attending public meetings, contacting your representatives, or joining local advocacy groups to have your voice heard on this issue.`
    
    return impact
  }

  const handleReadLater = (articleId: string) => {
    // TODO: Implement read later functionality
    // - Save to local storage or user account
    // - Add to dedicated "Read Later" section
    console.log(`Saving article ${articleId} for later reading`)
    // For now, just show a notification
    alert("Article saved to read later!")
  }

  const handleMakeAction = (articleId: string) => {
    const article = [...personalizedFeed, ...discoverFeed].find(a => a.id === articleId)
    if (!article) return

    // TODO: Open ActionButton.org modal with relevant civic action
    // This would integrate with actionbutton.org to show relevant civic actions
    console.log(`Opening action options for article: ${article.title}`)
    
    // For now, open a generic action page
    const actionUrl = `https://actionbutton.org/search?q=${encodeURIComponent(article.title)}`
    window.open(actionUrl, '_blank', 'noopener,noreferrer')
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
          onSummarize={handleImpactAnalysis}
          onReadLater={handleReadLater}
          onMakeAction={handleMakeAction}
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
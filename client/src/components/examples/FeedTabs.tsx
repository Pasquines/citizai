import FeedTabs from '../FeedTabs'

export default function FeedTabsExample() {
  const mockPersonalizedFeed = [
    {
      id: "1",
      title: "Local School Board Proposes New STEM Programs",
      summary: "The district is planning to introduce advanced robotics and coding curricula across all middle schools, with implementation beginning next fall semester.",
      source: "Education Today",
      publishedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      url: "https://example.com/stem-programs",
      matchedInterests: ["Education", "Technology"]
    },
    {
      id: "2", 
      title: "Community Garden Initiative Seeks Volunteers",
      summary: "A new sustainable agriculture project aims to transform unused city lots into productive community gardens, providing fresh produce for local food banks.",
      source: "Green City News",
      publishedAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
      url: "https://example.com/community-garden",
      matchedInterests: ["Environment", "Community Development"]
    }
  ]

  const mockDiscoverFeed = [
    {
      id: "3",
      title: "Mayor Announces Infrastructure Investment Plan",
      summary: "A comprehensive $50 million initiative will focus on upgrading roads, bridges, and digital infrastructure throughout the metropolitan area over the next five years.",
      source: "Metro Daily",
      publishedAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      url: "https://example.com/infrastructure-plan"
    },
    {
      id: "4",
      title: "Public Library Expands Digital Services",
      summary: "Citizens can now access virtual reality learning experiences, online career counseling, and expanded e-book collections through the library's new digital platform.",
      source: "Library Journal",
      publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
      url: "https://example.com/library-digital"
    }
  ]

  const handleSummarize = (articleId: string) => {
    console.log(`Summarize article ${articleId}`)
  }

  return (
    <div className="max-w-4xl p-6">
      <FeedTabs
        personalizedFeed={mockPersonalizedFeed}
        discoverFeed={mockDiscoverFeed}
        onSummarize={handleSummarize}
      />
    </div>
  )
}
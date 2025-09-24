import ArticleCard from '../ArticleCard'

export default function ArticleCardExample() {
  const mockArticle = {
    id: "1",
    title: "New Transit Initiative Approved for Downtown Corridor",
    summary: "City council unanimously approved a $2.3 million transit improvement project that will add dedicated bus lanes and improve accessibility features along the main downtown corridor. The project is expected to begin construction in early 2024.",
    source: "City Herald",
    publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
    url: "https://example.com/transit-initiative",
    matchedInterests: ["Transportation", "Urban Planning"]
  }

  const handleSummarize = (articleId: string) => {
    console.log(`Summarize article ${articleId}`)
  }

  return (
    <div className="max-w-2xl p-4">
      <ArticleCard 
        article={mockArticle}
        onSummarize={handleSummarize}
      />
    </div>
  )
}
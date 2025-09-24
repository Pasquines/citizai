import SummaryModal from '../SummaryModal'
import { Button } from "@/components/ui/button"
import { useState } from "react"

export default function SummaryModalExample() {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const mockArticle = {
    id: "1",
    title: "New Transit Initiative Approved for Downtown Corridor",
    url: "https://example.com/transit-initiative"
  }

  const mockSummary = "The city council has unanimously approved a comprehensive $2.3 million transit improvement project for the downtown corridor. Key features include dedicated bus lanes, enhanced accessibility features, and improved pedestrian infrastructure. Construction is scheduled to begin in early 2024 and will be completed in phases to minimize disruption to daily commuters. The initiative is expected to reduce travel times by 15% and significantly improve accessibility for residents with disabilities."

  const handleShowLoading = () => {
    setIsOpen(true)
    setIsLoading(true)
    setTimeout(() => setIsLoading(false), 2000)
  }

  return (
    <div className="p-6 space-y-4">
      <div className="space-x-4">
        <Button onClick={() => setIsOpen(true)}>
          Show Summary Modal
        </Button>
        <Button variant="outline" onClick={handleShowLoading}>
          Show Loading State
        </Button>
      </div>
      
      <SummaryModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        article={mockArticle}
        summary={isLoading ? undefined : mockSummary}
        isLoading={isLoading}
      />
    </div>
  )
}
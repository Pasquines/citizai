import PreferencesModal from '../PreferencesModal'
import { Button } from "@/components/ui/button"
import { useState } from "react"

export default function PreferencesModalExample() {
  const [isOpen, setIsOpen] = useState(false)

  const mockPreferences = {
    location: "San Francisco, CA",
    interests: ["Technology", "Transportation", "Environment"],
    sources: ["city-herald", "metro-daily"]
  }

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
    }
  ]

  const handleSave = async (preferences: any) => {
    console.log('Saving preferences:', preferences)
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000))
  }

  return (
    <div className="p-6">
      <Button onClick={() => setIsOpen(true)}>
        Open Preferences Modal
      </Button>
      
      <PreferencesModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        preferences={mockPreferences}
        availableSources={mockSources}
        onSave={handleSave}
      />
    </div>
  )
}
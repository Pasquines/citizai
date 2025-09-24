import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import { useUser } from "@/contexts/UserContext"
import OnboardingFlow from "@/components/OnboardingFlow"

interface OnboardingData {
  location: string
  interests: string[]
  sources: string[]
}

export default function Onboarding() {
  const [, setLocation] = useLocation()
  const { user, updatePreferences } = useUser()
  const [availableSources, setAvailableSources] = useState<Array<{ id: string; name: string; description?: string }>>([])

  useEffect(() => {
    // For now, use mock sources - in a real app this would come from /api/sources
    const mockSources = [
      {
        id: "public-voice",
        name: "Public Voice",
        description: "Community-focused journalism and local event coverage"
      },
      {
        id: "government-gazette",
        name: "Government Gazette",
        description: "Official government announcements and policy updates"
      },
      {
        id: "civic-times",
        name: "Civic Times", 
        description: "In-depth coverage of civic issues and community initiatives"
      },
      {
        id: "metro-daily", 
        name: "Metro Daily",
        description: "Regional news covering the metropolitan area"
      },
      {
        id: "city-herald",
        name: "City Herald",
        description: "Local government news and city council updates"
      }
    ]
    
    setAvailableSources(mockSources)
  }, [])

  const handleComplete = async (data: OnboardingData) => {
    if (!user) {
      console.error('No user found')
      return
    }

    try {
      // Update user preferences in the database
      await updatePreferences({
        location: data.location,
        interests: data.interests,
        sources: data.sources,
      })

      // Mark onboarding as complete
      await fetch(`/api/user/${user.id}/complete-onboarding`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      // Update user context
      const updatedUser = { ...user, onboardingComplete: true }
      localStorage.setItem('user', JSON.stringify(updatedUser))
      
      // Redirect to main dashboard
      setLocation('/')
    } catch (error) {
      console.error('Error completing onboarding:', error)
    }
  }

  return (
    <OnboardingFlow
      availableSources={availableSources}
      onComplete={handleComplete}
    />
  )
}
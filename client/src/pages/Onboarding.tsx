import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import OnboardingFlow from "@/components/OnboardingFlow"

export default function Onboarding() {
  const [, setLocation] = useLocation()
  const [availableSources, setAvailableSources] = useState<Array<{ id: string; name: string; description?: string }>>([])

  useEffect(() => {
    // TODO: Fetch available sources from /api/sources
    // For demo, use mock data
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
  }, [])

  const handleComplete = async (data: any) => {
    console.log('Onboarding completed:', data)
    
    // TODO: Save preferences to Supabase via /api/user/preferences
    // TODO: Set onboardingComplete to true in database
    
    // For demo, simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Redirect to main dashboard
    setLocation('/')
  }

  return (
    <OnboardingFlow
      availableSources={availableSources}
      onComplete={handleComplete}
    />
  )
}
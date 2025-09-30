import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import { useUser } from "@/contexts/UserContext"
import OnboardingFlow from "@/components/OnboardingFlow"

interface OnboardingData {
  language: string
  location: string
  interests: string[]
  sources: string[]
}

export default function Onboarding() {
  const [, setLocation] = useLocation()
  const { user, updatePreferences } = useUser()
  const [availableSources, setAvailableSources] = useState<Array<{ id: string; name: string; description?: string }>>([])

  useEffect(() => {
    const fetchSources = async () => {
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
        // Fallback to empty array - user will see error in UI
        setAvailableSources([]);
      }
    };
    
    fetchSources();
  }, [])

  const handleComplete = async (data: OnboardingData) => {
    if (!user) {
      console.error('No user found')
      return
    }

    try {
      // Update user preferences in the database
      await updatePreferences({
        language: data.language,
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
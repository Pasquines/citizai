import OnboardingFlow from '../OnboardingFlow'

export default function OnboardingFlowExample() {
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

  const handleComplete = (data: any) => {
    console.log('Onboarding completed with data:', data)
  }

  return (
    <OnboardingFlow
      availableSources={mockSources}
      onComplete={handleComplete}
    />
  )
}
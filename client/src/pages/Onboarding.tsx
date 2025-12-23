import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import { useAuth } from "@/hooks/use-auth"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import OnboardingFlow from "@/components/OnboardingFlow"
import { Loader2 } from "lucide-react"

interface OnboardingData {
  language: string
  location: string
  interests: string[]
  sources: string[]
}

export default function Onboarding() {
  const [, setLocation] = useLocation()
  const { user: authUser, isLoading } = useAuth()
  const queryClient = useQueryClient()
  const [availableSources, setAvailableSources] = useState<Array<{ id: string; name: string; description?: string }>>([])

  useEffect(() => {
    const fetchSources = async () => {
      try {
        const response = await fetch('/api/sources');
        if (!response.ok) {
          throw new Error(`Failed to fetch sources: ${response.status}`);
        }
        const sources = await response.json();
        setAvailableSources(sources);
      } catch (error) {
        console.error('Error fetching sources:', error);
        setAvailableSources([]);
      }
    };
    
    fetchSources();
  }, [])

  const completeOnboardingMutation = useMutation({
    mutationFn: async (data: OnboardingData) => {
      if (!authUser?.id) throw new Error('No user found');
      
      // Update user preferences
      const prefsRes = await fetch(`/api/user/preferences/${authUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: data.language,
          location: data.location,
          interests: data.interests,
          sources: data.sources,
        }),
      });
      
      if (!prefsRes.ok) throw new Error('Failed to update preferences');

      // Mark onboarding as complete
      const completeRes = await fetch(`/api/user/${authUser.id}/complete-onboarding`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (!completeRes.ok) throw new Error('Failed to complete onboarding');
      
      return completeRes.json();
    },
    onSuccess: (data) => {
      // Optimistically update the cache with onboardingComplete: true
      // This prevents the redirect loop where stale data sends user back to onboarding
      queryClient.setQueryData(['/api/user/preferences', authUser?.id], (oldData: any) => ({
        ...(oldData ?? {}),
        ...data,
        onboardingComplete: true,
      }));
      setLocation('/');
    },
    onError: (error) => {
      console.error('Error completing onboarding:', error);
    },
  });

  const handleComplete = async (data: OnboardingData) => {
    completeOnboardingMutation.mutate(data);
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!authUser) {
    window.location.href = '/api/login';
    return null;
  }

  return (
    <OnboardingFlow
      availableSources={availableSources}
      onComplete={handleComplete}
    />
  )
}

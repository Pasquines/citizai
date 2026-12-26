import type { AiAssistant } from "@shared/ai-assistants";
import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import { useClerk, useUser } from "@clerk/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import OnboardingFlow from "@/components/OnboardingFlow"
import { Loader2 } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import type { FeedOrder } from "@shared/feed-order";
import { Button } from "@/components/ui/button"
import { SiteFooter } from "@/components/SiteFooter"

interface OnboardingData {
  language: string
  location: string
  interests: string[]
  sources: string[]
  aiAssistant: AiAssistant
  feedOrder: FeedOrder
}

export default function Onboarding() {
  const [, setLocation] = useLocation()
  const { user: clerkUser, isLoaded } = useUser()
  const { signOut } = useClerk()
  const authUser = clerkUser ? { id: clerkUser.externalId ?? clerkUser.id } : null
  const isLoading = !isLoaded
  const queryClient = useQueryClient()
  const [availableSources, setAvailableSources] = useState<Array<{ id: string; name: string; description?: string; jurisdiction?: string }>>([])

  useEffect(() => {
    const fetchSources = async () => {
      try {
      const response = await apiRequest('GET', '/api/sources');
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
      const prefsRes = await apiRequest('PUT', `/api/user/preferences/${authUser.id}`, {
          language: data.language,
          location: data.location,
          interests: data.interests,
          sources: data.sources,
          aiAssistant: data.aiAssistant,
          feedOrder: data.feedOrder,
      });
      
      if (!prefsRes.ok) throw new Error('Failed to update preferences');

      // Mark onboarding as complete
      const completeRes = await apiRequest('POST', `/api/user/${authUser.id}/complete-onboarding`);
      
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
    window.location.href = '/sign-in';
    return null;
  }

  return (
    <div>
      <div className="absolute right-4 top-4 z-10">
        <Button variant="outline" onClick={() => signOut({ redirectUrl: "/" })}>
          Log out
        </Button>
      </div>
      <OnboardingFlow
        availableSources={availableSources}
        onComplete={handleComplete}
      />
      <SiteFooter signedIn />
    </div>
  )
}

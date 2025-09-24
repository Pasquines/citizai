import { useState } from "react"
import { useLocation } from "wouter"
import LoginForm from "@/components/LoginForm"

export default function Login() {
  const [, setLocation] = useLocation()

  const handleEmailSignIn = async (email: string, password: string) => {
    console.log('Sign in attempt:', email)
    // TODO: Implement Supabase authentication
    // For demo purposes, simulate successful login
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // TODO: Check if user has completed onboarding
    const hasCompletedOnboarding = false // This would come from your auth/db
    
    if (hasCompletedOnboarding) {
      setLocation('/')
    } else {
      setLocation('/onboarding')
    }
  }

  const handleEmailSignUp = async (email: string, password: string, name: string) => {
    console.log('Sign up attempt:', email, name)
    // TODO: Implement Supabase user creation
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // After signup, always go to onboarding
    setLocation('/onboarding')
  }

  const handleGoogleSignIn = () => {
    console.log('Google OAuth sign in')
    // TODO: Implement Supabase Google OAuth
    // For demo, redirect to onboarding
    setLocation('/onboarding')
  }

  return (
    <LoginForm
      onEmailSignIn={handleEmailSignIn}
      onEmailSignUp={handleEmailSignUp}
      onGoogleSignIn={handleGoogleSignIn}
    />
  )
}
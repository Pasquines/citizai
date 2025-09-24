import { useLocation } from "wouter"
import { useUser } from "@/contexts/UserContext"
import LoginForm from "@/components/LoginForm"

export default function Login() {
  const [, setLocation] = useLocation()
  const { login, signup } = useUser()

  const handleEmailSignIn = async (email: string, password: string) => {
    try {
      await login(email, password)
      
      // Get updated user from context to check onboarding status
      const storedUser = localStorage.getItem('user')
      if (storedUser) {
        const user = JSON.parse(storedUser)
        if (user.onboardingComplete) {
          setLocation('/')
        } else {
          setLocation('/onboarding')
        }
      }
    } catch (error) {
      console.error('Login error:', error)
      throw error
    }
  }

  const handleEmailSignUp = async (email: string, password: string, name: string) => {
    try {
      await signup(email, password, name)
      
      // After signup, always go to onboarding
      setLocation('/onboarding')
    } catch (error) {
      console.error('Signup error:', error)
      throw error
    }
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
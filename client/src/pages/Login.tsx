import { useLocation } from "wouter"
import { useUser } from "@/contexts/UserContext"
import LoginForm from "@/components/LoginForm"

export default function Login() {
  const [, setLocation] = useLocation()
  const { login, signup, updateUser } = useUser()

  const handleEmailSignIn = async (email: string, password: string) => {
    try {
      await login(email, password)
      
      // Get updated user from context to check onboarding status
      const storedUser = localStorage.getItem('user')
      console.log('Login successful, stored user:', storedUser)
      
      if (storedUser) {
        const user = JSON.parse(storedUser)
        console.log('User onboardingComplete:', user.onboardingComplete)
        
        // If onboardingComplete is explicitly false, go to onboarding
        // Otherwise (true, null, or undefined) go to dashboard
        if (user.onboardingComplete === false) {
          console.log('Redirecting to onboarding')
          setLocation('/onboarding')
        } else {
          console.log('Redirecting to dashboard')
          setLocation('/')
        }
      } else {
        // No user in storage, go to dashboard anyway
        console.log('No stored user, redirecting to dashboard')
        setLocation('/')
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

  const handleGoogleSignIn = async () => {
    console.log('Google OAuth sign in')
    try {
      // Create a temporary Google user for MVP and save to database
      const tempUserData = {
        email: `google.user.${Math.random().toString(36).substr(2, 6)}@example.com`,
        password: 'temp-password', // This won't be used for Google users
        name: 'Google User'
      }
      
      // Use the existing signup flow to create the user in the database
      await signup(tempUserData.email, tempUserData.password, tempUserData.name)
      
      // Redirect to onboarding
      setLocation('/onboarding')
    } catch (error) {
      console.error('Google sign-in error:', error)
    }
  }

  return (
    <LoginForm
      onEmailSignIn={handleEmailSignIn}
      onEmailSignUp={handleEmailSignUp}
      onGoogleSignIn={handleGoogleSignIn}
    />
  )
}
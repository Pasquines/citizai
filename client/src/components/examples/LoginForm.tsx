import LoginForm from '../LoginForm'

export default function LoginFormExample() {
  const handleEmailSignIn = async (email: string, password: string) => {
    console.log('Email sign in:', email, password)
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000))
  }

  const handleEmailSignUp = async (email: string, password: string, name: string) => {
    console.log('Email sign up:', email, password, name)
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000))
  }

  const handleGoogleSignIn = () => {
    console.log('Google sign in clicked')
  }

  return (
    <LoginForm
      onEmailSignIn={handleEmailSignIn}
      onEmailSignUp={handleEmailSignUp}
      onGoogleSignIn={handleGoogleSignIn}
    />
  )
}
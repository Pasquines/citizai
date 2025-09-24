import Header from '../Header'

export default function HeaderExample() {
  const mockUser = {
    name: "Alex Johnson",
    email: "alex@example.com",
    avatar: "https://i.pravatar.cc/150?seed=alex"
  }

  const handleSettings = () => console.log('Settings clicked')
  const handleLogout = () => console.log('Logout clicked')

  return (
    <Header 
      user={mockUser}
      onSettingsClick={handleSettings}
      onLogoutClick={handleLogout}
    />
  )
}
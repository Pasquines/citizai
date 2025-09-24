import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Settings, LogOut } from "lucide-react"
import { useState } from "react"

interface HeaderProps {
  user?: {
    name: string
    email: string
    avatar?: string
  }
  onSettingsClick?: () => void
  onLogoutClick?: () => void
}

export default function Header({ user, onSettingsClick, onLogoutClick }: HeaderProps) {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)

  return (
    <header className="border-b bg-card px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-semibold text-primary">Citizai</h1>
          <p className="text-sm text-muted-foreground">Your civic life, simplified</p>
        </div>
        
        {user && (
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={onSettingsClick}
              data-testid="button-settings"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" />
            </Button>
            
            <div className="relative">
              <Button
                variant="ghost"
                className="flex items-center space-x-2 px-2"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                data-testid="button-user-menu"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatar} />
                  <AvatarFallback>{user.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium">{user.name}</span>
              </Button>
              
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-popover border border-popover-border rounded-md shadow-lg z-50">
                  <div className="p-2">
                    <Button
                      variant="ghost"
                      className="w-full justify-start"
                      onClick={() => {
                        onLogoutClick?.()
                        setIsUserMenuOpen(false)
                      }}
                      data-testid="button-logout"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign out
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
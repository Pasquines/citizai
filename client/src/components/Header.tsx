import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Settings } from "lucide-react"

interface HeaderProps {
  onSettingsClick?: () => void
  user?: {
    name: string
    email: string
  }
}

export default function Header({ onSettingsClick, user }: HeaderProps) {

  return (
    <header className="border-b bg-card px-6 py-4 w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-semibold text-primary">Citizai</h1>
          <p className="text-sm text-muted-foreground">Your civic life, simplified</p>
        </div>
        
        <div className="flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`} alt={user.name} />
                <AvatarFallback data-testid="avatar-fallback">
                  {user.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div className="text-sm">
                <p className="font-medium leading-none" data-testid="text-user-name-header">{user.name}</p>
                <p className="text-muted-foreground text-xs" data-testid="text-user-email-header">{user.email}</p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onSettingsClick}
            data-testid="button-settings"
            aria-label="Settings"
          >
            <Settings className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  )
}
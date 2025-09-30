import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { Settings, LogOut, User, Activity } from "lucide-react"

interface HeaderProps {
  onSettingsClick?: () => void
  onSignOut?: () => void
  user?: {
    name: string
    email: string
  }
  legislativeStatus?: Array<{
    id: string
    name: string
    status: string
    lastUpdated: string
  }>
}

export default function Header({ onSettingsClick, onSignOut, user, legislativeStatus = [] }: HeaderProps) {

  return (
    <header className="border-b bg-card px-6 py-4 w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 flex-wrap">
          <h1 className="text-2xl font-semibold text-primary">Citizai</h1>
          
          {legislativeStatus.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap" data-testid="legislative-status-container">
              <Activity className="h-4 w-4 text-muted-foreground" />
              {legislativeStatus.map((status) => (
                <Badge 
                  key={status.id}
                  variant={status.status === "In Session" ? "default" : "secondary"}
                  className="text-xs"
                  data-testid={`badge-legislative-${status.id}`}
                >
                  {status.name}: {status.status}
                </Badge>
              ))}
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-3">
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="flex items-center gap-3 hover-elevate"
                  data-testid="button-user-menu"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`} alt={user.name} />
                    <AvatarFallback data-testid="avatar-fallback">
                      {user.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-sm">
                    <p className="font-medium leading-none" data-testid="text-user-name-header">{user.name}</p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56" data-testid="menu-user-dropdown">
                <DropdownMenuItem onClick={onSettingsClick} data-testid="menu-item-settings">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onSignOut} data-testid="menu-item-sign-out">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  )
}
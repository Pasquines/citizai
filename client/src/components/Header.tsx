import { Button } from "@/components/ui/button"
import { Settings } from "lucide-react"

interface HeaderProps {
  onSettingsClick?: () => void
}

export default function Header({ onSettingsClick }: HeaderProps) {

  return (
    <header className="border-b bg-card px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-semibold text-primary">Citizai</h1>
          <p className="text-sm text-muted-foreground">Your civic life, simplified</p>
        </div>
        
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
    </header>
  )
}
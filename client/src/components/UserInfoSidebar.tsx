import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { 
  MapPin, 
  Briefcase, 
  Bookmark, 
  Calendar, 
  HelpCircle, 
  Library,
  Map,
  Users,
  Rss
} from "lucide-react"

interface AppSidebarProps {
  user: {
    name: string
    email: string
    location?: {
      city: string
      state: string
    }
    districts?: {
      house?: string
      senate?: string
      localHouse?: string
      localSenate?: string
    }
    occupation?: string
  }
  onSavedArticlesClick?: () => void
  savedArticlesCount?: number
  onActionsClick?: () => void
  actionsCount?: number
  onHelpCenterClick?: () => void
  onCalendarClick?: () => void
  onResourcesClick?: () => void
  onFeedsClick?: () => void
}

export function AppSidebar({ 
  user, 
  onSavedArticlesClick,
  savedArticlesCount = 0,
  onActionsClick,
  actionsCount = 0,
  onHelpCenterClick,
  onCalendarClick,
  onResourcesClick,
  onFeedsClick
}: AppSidebarProps) {
  const { location, districts, occupation } = user || {
    location: { city: "San Juan", state: "Puerto Rico" },
    districts: { house: "At-Large", senate: "At-Large", localHouse: "1", localSenate: "1" },
    occupation: "Software Engineer"
  }

  // Navigation items
  const navItems = [
    {
      title: "Feeds",
      icon: Rss,
      onClick: onFeedsClick,
      testId: "button-feeds",
      badge: 0
    },
    {
      title: "Saved articles",
      icon: Bookmark,
      onClick: onSavedArticlesClick,
      testId: "button-saved-articles",
      badge: savedArticlesCount
    },
    {
      title: "My actions",
      icon: Users,
      onClick: onActionsClick,
      testId: "button-actions",
      badge: actionsCount
    },
    {
      title: "Civic calendar",
      icon: Calendar,
      onClick: onCalendarClick,
      testId: "button-calendar",
      badge: 0
    },
    {
      title: "Help center",
      icon: HelpCircle,
      onClick: onHelpCenterClick,
      testId: "button-help-center",
      badge: 0
    },
    {
      title: "Civic resources",
      icon: Library,
      onClick: onResourcesClick,
      testId: "button-resources",
      badge: 0
    }
  ]

  return (
    <Sidebar className="z-10">
      <SidebarContent className="p-6 pt-28 space-y-6">
        {/* User Profile */}
        <SidebarGroup>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg" data-testid="text-user-name">{user?.name || "Guest User"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Location */}
              {location && (
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div className="text-sm">
                    <p className="font-medium">Location</p>
                    <p className="text-muted-foreground" data-testid="text-user-location">{location.city}, {location.state}</p>
                  </div>
                </div>
              )}

              {/* Occupation */}
              {occupation && (
                <div className="flex items-start gap-2">
                  <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div className="text-sm">
                    <p className="font-medium">Occupation</p>
                    <p className="text-muted-foreground" data-testid="text-user-occupation">{occupation}</p>
                  </div>
                </div>
              )}

              {/* Political Districts */}
              {districts && (
                <div className="space-y-3">
                  <Separator />
                  <div className="flex items-start gap-2">
                    <Map className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div className="text-sm space-y-1 flex-1">
                      <p className="font-medium">Political Districts</p>
                      {districts.house && (
                        <p className="text-muted-foreground" data-testid="text-district-house">US House: District {districts.house}</p>
                      )}
                      {districts.senate && (
                        <p className="text-muted-foreground" data-testid="text-district-senate">US Senate: District {districts.senate}</p>
                      )}
                      {districts.localHouse && (
                        <p className="text-muted-foreground" data-testid="text-district-local-house">State House: District {districts.localHouse}</p>
                      )}
                      {districts.localSenate && (
                        <p className="text-muted-foreground" data-testid="text-district-local-senate">State Senate: District {districts.localSenate}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </SidebarGroup>

        {/* Navigation Links */}
        <SidebarGroup>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Civic tools</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <SidebarMenu>
                {navItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      onClick={item.onClick}
                      data-testid={item.testId}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                      {item.badge > 0 && (
                        <Badge className="ml-auto no-default-active-elevate" data-testid="badge-actions-count">
                          {item.badge}
                        </Badge>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </CardContent>
          </Card>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
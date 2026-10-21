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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  MapPin, 
  Briefcase, 
  Bookmark, 
  Calendar, 
  HelpCircle, 
  Library,
  Users,
  Rss,
  UserCircle,
  FileText,
  MessageCircle,
} from "lucide-react"
import { homeText, useInterfaceLanguage } from "@/lib/interface-language"

interface AppSidebarProps {
  user: {
    name: string
    email: string
    location?: {
      city: string
      state?: string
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
  onCivicProfileClick?: () => void
  onBillSearchClick?: () => void
  onCivicChatClick?: () => void
  onLocationClick?: () => void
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
  onFeedsClick,
  onCivicProfileClick,
  onBillSearchClick,
  onCivicChatClick,
  onLocationClick,
}: AppSidebarProps) {
  const language = useInterfaceLanguage()
  const { location, occupation } = user || {}

  // Navigation items
  const navItems = [
    {
      title: homeText("feeds", language),
      icon: Rss,
      onClick: onFeedsClick,
      testId: "button-feeds",
      badge: 0
    },
    {
      title: homeText("savedArticles", language),
      icon: Bookmark,
      onClick: onSavedArticlesClick,
      testId: "button-saved-articles",
      badge: savedArticlesCount
    },
    {
      title: homeText("myActions", language),
      icon: Users,
      onClick: onActionsClick,
      testId: "button-actions",
      badge: actionsCount
    },
    {
      title: homeText("civicCalendar", language),
      icon: Calendar,
      onClick: onCalendarClick,
      testId: "button-calendar",
      badge: 0
    },
    {
      title: homeText("helpCenter", language),
      icon: HelpCircle,
      onClick: onHelpCenterClick,
      testId: "button-help-center",
      badge: 0
    },
    {
      title: homeText("civicResources", language),
      icon: Library,
      onClick: onResourcesClick,
      testId: "button-resources",
      badge: 0
    },
    {
      title: homeText("civicProfile", language),
      icon: UserCircle,
      // Location/interests are edited by the existing preferences editor.
      // The supplemental profile wizard does not contain those controls.
      onClick: onLocationClick ?? onCivicProfileClick,
      testId: "button-civic-profile",
      badge: 0
    },
    {
      title: homeText("searchBills", language),
      icon: FileText,
      onClick: onBillSearchClick,
      testId: "button-bill-search",
      badge: 0
    },
    {
      title: homeText("civicChat", language),
      icon: MessageCircle,
      onClick: onCivicChatClick,
      testId: "button-civic-chat-sidebar",
      badge: 0
    },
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
                    <p className="font-medium">{homeText("location", language)}</p>
                    <p className="text-muted-foreground" data-testid="text-user-location">
                      {location.city}{location.state ? `, ${location.state}` : ""}
                    </p>
                  </div>
                </div>
              )}
              {!location && (
                <div className="text-sm text-muted-foreground">
                  <p>{homeText("addLocationForLocalResources", language)}</p>
                  {onLocationClick && (
                    <Button variant="ghost" className="h-auto px-0 underline" onClick={onLocationClick}>
                      {homeText("addLocation", language)}
                    </Button>
                  )}
                </div>
              )}

              {/* Occupation */}
              {occupation && (
                <div className="flex items-start gap-2">
                  <Briefcase className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <div className="text-sm">
                    <p className="font-medium">{homeText("occupation", language)}</p>
                    <p className="text-muted-foreground" data-testid="text-user-occupation">{occupation}</p>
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
              <CardTitle className="text-lg">{homeText("civicTools", language)}</CardTitle>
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
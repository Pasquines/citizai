import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { CountBadge } from "@/components/ui/count-badge"
import { 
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
import { useLocation } from "wouter"

interface AppSidebarProps {
  user: {
    name: string
    email: string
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
  const { state } = useSidebar()
  const [location] = useLocation()
  const currentItem: Record<string, string> = {
    "/": "button-feeds",
    "/saved": "button-saved-articles",
    "/actions": "button-actions",
    "/calendar": "button-calendar",
    "/help": "button-help-center",
    "/resources": "button-resources",
  }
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
    <Sidebar collapsible="icon" className="z-10">
      <SidebarHeader className="items-end px-3 pt-24 pb-0">
        <SidebarTrigger
          aria-label={homeText(state === "expanded" ? "sidebarCollapse" : "sidebarExpand", language)}
          title={homeText(state === "expanded" ? "sidebarCollapse" : "sidebarExpand", language)}
          data-testid="button-sidebar-toggle"
        />
      </SidebarHeader>
      <SidebarContent className="space-y-2 p-3 pt-3 group-data-[collapsible=icon]:px-2">
        {/* Navigation Links */}
        <SidebarGroup className="group-data-[collapsible=icon]:px-0">
          <SidebarGroupLabel>{homeText("civicTools", language)}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    onClick={item.onClick}
                    data-testid={item.testId}
                    aria-label={item.title}
                    tooltip={item.title}
                    isActive={currentItem[location] === item.testId}
                    aria-current={currentItem[location] === item.testId ? "page" : undefined}
                    className="group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:shrink-0"
                  >
                    <item.icon />
                    <span className="group-data-[collapsible=icon]:hidden">{item.title}</span>
                    {item.badge > 0 && (
                      <CountBadge
                        count={item.badge}
                        className="ml-auto group-data-[collapsible=icon]:hidden"
                        data-testid={item.testId === "button-actions" ? "badge-actions-count" : "badge-saved-articles-count"}
                      />
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
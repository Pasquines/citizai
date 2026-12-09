import FeedbackDialog from "@/components/FeedbackDialog"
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
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { 
  Bookmark,
  MessageSquareText,
  Calendar, 
  HelpCircle, 
  Library,
  Users,
  Rss,
  UserCircle,
  FileText,
  MessageCircle,
  BarChart3,
} from "lucide-react"
import { homeText, useInterfaceLanguage } from "@/lib/interface-language"
import { useLocation } from "wouter"
import { useQuery } from "@tanstack/react-query"
import { getQueryFn } from "@/lib/queryClient"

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
  const [location, navigate] = useLocation()
  // Only the Citizai team gets the Usage link; everyone else's check fails quietly.
  const { data: admin } = useQuery<{ admin: boolean } | null>({
    queryKey: ["/api/admin/me"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false,
    staleTime: Infinity,
  })
  const highlightRef = useRef<HTMLSpanElement | null>(null)
  const [selectedItem, setSelectedItem] = useState<string | null>(null)
  const [focusedItem, setFocusedItem] = useState<string | null>(null)
  const currentItem: Record<string, string> = {
    "/": "button-feeds",
    "/saved": "button-saved-articles",
    "/actions": "button-actions",
    "/calendar": "button-calendar",
    "/help": "button-help-center",
    "/resources": "button-resources",
    "/admin": "button-admin-usage",
  }
  // Navigation items
  const [feedbackOpen, setFeedbackOpen] = useState(false)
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
    {
      title: language === "es" ? "Enviar comentarios" : "Send feedback",
      icon: MessageSquareText,
      onClick: () => setFeedbackOpen(true),
      testId: "button-feedback",
      badge: 0,
    },
    ...(admin?.admin ? [{
      title: "Usage",
      icon: BarChart3,
      onClick: () => navigate("/admin"),
      testId: "button-admin-usage",
      badge: 0,
    }] : []),
  ]

  const routeItem = currentItem[location] ?? null
  const activeItem = focusedItem ?? selectedItem ?? routeItem

  useLayoutEffect(() => {
    const highlight = highlightRef.current
    const menu = highlight?.parentElement
    if (!menu || !highlight) return
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const target = activeItem
          ? menu.querySelector<HTMLElement>(`[data-testid="${activeItem}"]`)
          : null
        if (!target) {
          highlight.dataset.visible = "false"
          return
        }
        // Layout offsets, not screen rects: intro and sidebar transforms would
        // otherwise freeze a scaled-down size into the highlight.
        let left = 0
        let top = 0
        for (let node: HTMLElement | null = target; node && node !== menu; node = node.offsetParent as HTMLElement | null) {
          left += node.offsetLeft
          top += node.offsetTop
        }
        const width = target.offsetWidth
        const height = target.offsetHeight
        // Real size, not a scaled 1px box: some browsers render the scaled box short.
        highlight.style.width = `${Math.max(width, 1)}px`
        highlight.style.height = `${Math.max(height, 1)}px`
        highlight.style.transform = `translate(${left}px, ${top}px)`
        highlight.dataset.visible = "true"
      })
    }
    const observer = new ResizeObserver(update)
    observer.observe(menu)
    menu.querySelectorAll("[data-sidebar='menu-button']").forEach((item) => observer.observe(item))
    const mutationObserver = new MutationObserver(update)
    mutationObserver.observe(menu, { subtree: true, attributes: true, attributeFilter: ["data-active"] })
    update()
    window.addEventListener("resize", update)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      mutationObserver.disconnect()
      window.removeEventListener("resize", update)
    }
  }, [activeItem, state])

  useEffect(() => {
    setSelectedItem(null)
    setFocusedItem(null)
  }, [location])

  return (
    <Sidebar collapsible="icon" className="z-10">
      {/* The section label and the collapse button share one row: no empty row above the tools. */}
      <SidebarHeader className="flex-row items-center justify-between gap-2 px-3 pt-24 pb-0 group-data-[collapsible=icon]:justify-center">
        <SidebarGroupLabel id="sidebar-civic-tools" className="group-data-[collapsible=icon]:mt-0 group-data-[collapsible=icon]:hidden">
          {homeText("civicTools", language)}
        </SidebarGroupLabel>
        <SidebarTrigger
          aria-label={homeText(state === "expanded" ? "sidebarCollapse" : "sidebarExpand", language)}
          title={homeText(state === "expanded" ? "sidebarCollapse" : "sidebarExpand", language)}
          data-testid="button-sidebar-toggle"
        />
      </SidebarHeader>
      <SidebarContent className="space-y-2 p-3 pt-1 group-data-[collapsible=icon]:px-2">
        {/* Navigation Links */}
        <SidebarGroup className="pt-0 group-data-[collapsible=icon]:px-0" role="group" aria-labelledby="sidebar-civic-tools">
          <SidebarGroupContent>
            <SidebarMenu
              className="citizai-sidebar-motion-menu"
              onFocusCapture={(event) => {
                const button = (event.target as HTMLElement).closest<HTMLElement>("[data-testid]")
                if (button?.dataset.testid?.startsWith("button-")) setFocusedItem(button.dataset.testid)
              }}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocusedItem(null)
              }}
            >
              <span ref={highlightRef} aria-hidden="true" data-motion="sidebar-highlight" data-visible="false" />
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    onClick={() => {
                      setSelectedItem(item.testId)
                      item.onClick?.()
                    }}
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
                      <CountBadge tone="quiet"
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
      <FeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} language={language} />
    </Sidebar>
  )
}
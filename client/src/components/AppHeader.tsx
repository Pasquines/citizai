import { useEffect, useState } from "react"
import { SiteFooter } from "@/components/SiteFooter"
import { useLocation } from "wouter"
import { useUser, useClerk } from "@clerk/react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import Header from "@/components/Header"
import { SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/UserInfoSidebar"
import { InterfaceLanguageProvider } from "@/lib/interface-language"
import { apiRequest } from "@/lib/queryClient"

type Notification = { id: string; message: string; timestamp: Date; read: boolean }

function getUserLocation(location?: string) {
  const trimmed = location?.trim()
  if (!trimmed) return undefined
  const [city, ...rest] = trimmed.split(",")
  return { city: city.trim(), state: rest.join(",").trim() }
}

/**
 * The signed-in site header for every page outside the home dashboard.
 * Sticky, so it stays in view while the page scrolls.
 */
export function AppHeader() {
  const [, setLocation] = useLocation()
  const { user: clerkUser } = useUser()
  const { signOut } = useClerk()
  const queryClient = useQueryClient()
  const authId = clerkUser ? clerkUser.externalId ?? clerkUser.id : null
  const displayEmail = clerkUser?.primaryEmailAddress?.emailAddress || ""
  const displayName = clerkUser?.fullName || displayEmail || "User"

  // Same cache key as the dashboard, so moving between pages doesn't refetch.
  const { data: profile } = useQuery({
    queryKey: ["/api/user/preferences", authId],
    queryFn: async () => {
      if (!authId) return null
      const res = await apiRequest("GET", `/api/user/preferences/${authId}`)
      if (res.status === 404) return null
      if (!res.ok) throw new Error("Failed to fetch user profile")
      return res.json()
    },
    enabled: !!authId,
  })

  const notificationsKey = ["/api/user/notifications", profile?.id]
  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: notificationsKey,
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/user/${profile.id}/notifications`)
      if (!res.ok) return []
      const data = await res.json()
      return data.map((n: any) => ({ ...n, timestamp: new Date(n.createdAt || n.timestamp) }))
    },
    enabled: !!profile?.id,
  })

  const markRead = async (path: string, update: (list: Notification[]) => Notification[]) => {
    if (!profile?.id) return
    try {
      const res = await apiRequest("POST", path)
      if (res.ok) queryClient.setQueryData<Notification[]>(notificationsKey, (prev = []) => update(prev))
    } catch {
      // Leave the list unchanged if the request fails.
    }
  }

  const [isScrolled, setIsScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const openSettings = () => setLocation("/?settings=1")

  return (
    <div className={`sticky top-0 z-[200] transition-shadow duration-200 ${isScrolled ? "shadow-sm" : ""}`}>
      <Header
        onSettingsClick={openSettings}
        onLocationClick={openSettings}
        onSignOut={() => { signOut({ redirectUrl: "/" }) }}
        onMobileMenuClick={() => setLocation("/?open=menu")}
        user={clerkUser ? {
          name: displayName,
          email: displayEmail,
          location: getUserLocation(profile?.location),
          occupation: profile?.occupation || undefined,
        } : undefined}
        notifications={notifications}
        onNotificationClick={(id) => markRead(`/api/user/${profile?.id}/notifications/${id}/read`, list => list.map(n => n.id === id ? { ...n, read: true } : n))}
        onMarkAllRead={() => markRead(`/api/user/${profile?.id}/notifications/read-all`, list => list.map(n => ({ ...n, read: true })))}
      />
    </div>
  )
}

/**
 * Signed-in layout for pages outside the home dashboard: the same sticky header
 * and civic tools sidebar, so navigation never disappears between pages.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation()
  const { user: clerkUser } = useUser()
  const authId = clerkUser ? clerkUser.externalId ?? clerkUser.id : null
  const displayEmail = clerkUser?.primaryEmailAddress?.emailAddress || ""
  const displayName = clerkUser?.fullName || displayEmail || "User"
  const storageKey = authId ? `citizai:sidebar:${encodeURIComponent(authId)}` : null

  const [sidebarOpen, setSidebarOpen] = useState(true)
  useEffect(() => {
    if (!storageKey) return
    try { setSidebarOpen(localStorage.getItem(storageKey) !== "collapsed") } catch { /* storage optional */ }
  }, [storageKey])

  const { data: profile } = useQuery<{ language?: string } | null>({ queryKey: ["/api/user/preferences", authId], enabled: false })
  const listQuery = (path: string) => async () => {
    if (!authId) return []
    const res = await apiRequest("GET", `/api/user/${authId}/${path}`)
    return res.ok ? res.json() : []
  }
  // Same cache keys as the dashboard, so counts match without refetching.
  const { data: saved = [] } = useQuery<unknown[]>({ queryKey: ["/api/user", authId, "saved-articles"], queryFn: listQuery("saved-articles"), enabled: !!authId })
  const { data: positions = [] } = useQuery<unknown[]>({ queryKey: ["/api/user", authId, "positions"], queryFn: listQuery("positions"), enabled: !!authId })
  const { data: reports = [] } = useQuery<unknown[]>({ queryKey: ["/api/user", authId, "reports"], queryFn: listQuery("reports"), enabled: !!authId })

  // Items that open a home dialog go back home and open it there.
  const openOnHome = (panel: string) => setLocation(`/?open=${panel}`)

  return (
    <InterfaceLanguageProvider language={profile?.language}>
      <SidebarProvider
        style={{ "--sidebar-width": "20rem", "--sidebar-width-icon": "4rem" } as React.CSSProperties}
        open={sidebarOpen}
        persistState={false}
        onOpenChange={(open) => {
          setSidebarOpen(open)
          if (storageKey) { try { localStorage.setItem(storageKey, open ? "expanded" : "collapsed") } catch { /* optional */ } }
        }}
      >
        <div className="flex min-h-screen w-full flex-col">
          <AppHeader />
          <div className="flex flex-1">
            {clerkUser && (
              <div className="hidden lg:block">
                <AppSidebar
                  user={{ name: displayName, email: displayEmail }}
                  onFeedsClick={() => openOnHome("feeds")}
                  onSavedArticlesClick={() => setLocation("/saved")}
                  savedArticlesCount={saved.length}
                  onActionsClick={() => setLocation("/actions")}
                  actionsCount={positions.length + reports.length}
                  onCalendarClick={() => setLocation("/calendar")}
                  onHelpCenterClick={() => setLocation("/help")}
                  onResourcesClick={() => setLocation("/resources")}
                  onLocationClick={() => setLocation("/?settings=1")}
                  onBillSearchClick={() => openOnHome("laws")}
                  onCivicChatClick={() => openOnHome("chat")}
                />
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex-1">{children}</div>
              <SiteFooter signedIn />
            </div>
          </div>
        </div>
      </SidebarProvider>
    </InterfaceLanguageProvider>
  )
}

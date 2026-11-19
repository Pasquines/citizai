import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { CountBadge } from "@/components/ui/count-badge"
import { Settings, LogOut, Bell, Menu, MapPin, Briefcase } from "lucide-react"
import { t } from "@/lib/translations"
import { homeText, useInterfaceLanguage } from "@/lib/interface-language"
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png"

interface HeaderProps {
  onSettingsClick?: () => void
  onSignOut?: () => void
  onMobileMenuClick?: () => void
  user?: {
    name: string
    email: string
    language?: string
    location?: { city: string; state?: string }
    occupation?: string
  }
  legislativeStatus?: Array<{
    id: string
    name: string
    status: string
    sourceUrl?: string
    lastUpdated?: string | null
    fetchedAt?: string | null
    reason?: string
  }>
  notifications?: Array<{
    id: string
    message: string
    timestamp: Date
    read: boolean
  }>
  onNotificationClick?: (notificationId: string) => void
  onMarkAllRead?: () => void
  onLocationClick?: () => void
}

export default function Header({ onSettingsClick, onSignOut, onMobileMenuClick, user, legislativeStatus = [], notifications = [], onNotificationClick, onMarkAllRead, onLocationClick }: HeaderProps) {
  const lang = useInterfaceLanguage()
  const unreadCount = notifications.filter(n => !n.read).length
  const notificationButtonLabel = lang === "es"
    ? unreadCount === 0
      ? "Notificaciones, ninguna sin leer"
      : unreadCount === 1
        ? "Notificaciones, 1 notificación sin leer"
        : `Notificaciones, ${unreadCount} sin leer`
    : unreadCount === 0
      ? "Notifications, no unread notifications"
      : unreadCount === 1
        ? "Notifications, 1 unread notification"
        : `Notifications, ${unreadCount} unread`

  const legislativeUrls: Record<string, string> = {
    us_senate: "https://www.senate.gov",
    us_house: "https://www.house.gov",
    pr_senate: "https://senado.pr.gov",
    pr_house: "https://www.camara.pr.gov"
  }

  const federalStatuses = legislativeStatus.filter(s => s.id.startsWith('us_'))
  const localStatuses = legislativeStatus.filter(s => s.id.startsWith('pr_'))
  const statusLabel = (status: string) => {
    if (status === "In Session") return lang === "es" ? "En sesión" : "In Session"
    if (status === "Adjourned") return lang === "es" ? "En receso" : "Adjourned"
    return lang === "es" ? "Desconocido" : "Unknown"
  }
  const statusTone = (status: string) => status === "In Session"
    ? "bg-emerald-600"
    : status === "Adjourned"
      ? "bg-muted-foreground/60"
      : "border border-amber-700 bg-amber-100 dark:bg-amber-900/30"
  const statusName = (status: (typeof legislativeStatus)[number]) =>
    status.name || `${status.id.includes("senate") ? t("senate", lang) : t("house", lang)}`
  const statusTitle = (status: (typeof legislativeStatus)[number]) => {
    const label = `${statusName(status)}: ${statusLabel(status.status)}`
    const updated = status.lastUpdated
      ? ` · ${lang === "es" ? "Actualizado" : "Updated"}: ${status.lastUpdated}`
      : ` · ${lang === "es" ? "Sin observación confirmada" : "No confirmed observation"}`
    const checked = status.fetchedAt
      ? ` · ${lang === "es" ? "Última consulta" : "Last checked"}: ${status.fetchedAt}` : ""
    const reason = status.reason
      ? ` · ${lang === "es" ? "No se puede confirmar el estado actual con datos oficiales recientes." : status.reason}` : ""
    return `${label}${updated}${checked}${reason}`
  }
  const statusLink = (status: (typeof legislativeStatus)[number]) =>
    status.sourceUrl || legislativeUrls[status.id]

  return (
    <header className="border-b bg-card px-3 sm:px-6 py-3 sm:py-4 w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <img src={citizaiIcon} alt="Citizai" className="h-7 w-7 dark:invert" />
          <h1 className="text-2xl font-semibold text-black dark:text-white">Citizai</h1>
        </div>
        
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          {/* Mobile Menu Button - visible first on mobile for prominence */}
          {user && (
            <Button
              variant="default"
              size="icon"
              className="lg:hidden bg-primary hover:bg-primary/90 flex-shrink-0"
              onClick={onMobileMenuClick}
              data-testid="button-mobile-menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          
          {/* Legislative status - hidden on mobile */}
          {legislativeStatus.length > 0 && (
            <div className="hidden md:flex flex-col gap-0.5 text-right mr-2 flex-shrink-0" data-testid="legislative-status-container">
              {federalStatuses.length > 0 && (
                <div className="flex items-center gap-2 justify-end">
                  {federalStatuses.map((status) => (
                    <a
                      key={status.id}
                      href={statusLink(status)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 hover-elevate px-2 py-0.5 rounded-md transition-colors"
                      data-testid={`link-legislative-${status.id}`}
                      aria-label={`${lang === "es" ? "Fuente oficial; estado legislativo" : "Official source; legislative status"}: ${statusTitle(status)}`}
                      title={statusTitle(status)}
                    >
                      <div 
                        className={`h-2 w-2 rounded-full ${
                          statusTone(status.status)
                        }`}
                        data-testid={`dot-legislative-${status.id}`}
                      />
                      <span className="text-xs text-muted-foreground">
                        {homeText("unitedStatesAbbrev", lang)} {status.id.includes('senate') ? t('senate', lang) : t('house', lang)} · {statusLabel(status.status)}
                      </span>
                    </a>
                  ))}
                </div>
              )}
              {localStatuses.length > 0 && (
                <div className="flex items-center gap-2 justify-end">
                  {localStatuses.map((status) => (
                    <a
                      key={status.id}
                      href={statusLink(status)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 hover-elevate px-2 py-0.5 rounded-md transition-colors"
                      data-testid={`link-legislative-${status.id}`}
                      aria-label={`${lang === "es" ? "Fuente oficial; estado legislativo" : "Official source; legislative status"}: ${statusTitle(status)}`}
                      title={statusTitle(status)}
                    >
                      <div 
                        className={`h-2 w-2 rounded-full ${
                          statusTone(status.status)
                        }`}
                        data-testid={`dot-legislative-${status.id}`}
                      />
                      <span className="text-xs text-muted-foreground">
                        PR {status.id.includes('senate') ? t('senate', lang) : t('house', lang)} · {statusLabel(status.status)}
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="relative flex-shrink-0 overflow-visible"
                  data-testid="button-notifications"
                  aria-label={notificationButtonLabel}
                >
                  <Bell className="h-5 w-5" aria-hidden="true" />
                  <CountBadge
                    count={unreadCount}
                    floating
                    aria-hidden="true"
                    data-testid="badge-notification-count"
                  />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80" data-testid="menu-notifications">
                <div className="flex items-center justify-between px-4 py-2 border-b">
                  <h3 className="font-semibold">{t('notifications', lang)}</h3>
                  {unreadCount > 0 && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={onMarkAllRead}
                      data-testid="button-mark-all-read"
                    >
                      {t('markAllRead', lang)}
                    </Button>
                  )}
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                      {t('noNotifications', lang)}
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <DropdownMenuItem
                        key={notification.id}
                        onClick={() => onNotificationClick?.(notification.id)}
                        className={`px-4 py-3 cursor-pointer ${!notification.read ? 'bg-accent/50' : ''}`}
                        data-testid={`notification-${notification.id}`}
                      >
                        <div className="flex flex-col gap-1 w-full">
                          <p className="text-sm">{notification.message}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(notification.timestamp).toLocaleDateString(lang === "es" ? "es-ES" : "en-US")} {lang === "es" ? "a las" : "at"} {new Date(notification.timestamp).toLocaleTimeString(lang === "es" ? "es-ES" : "en-US")}
                          </p>
                        </div>
                        {!notification.read && (
                          <Badge variant="default" className="ml-2 h-2 w-2 p-0" />
                        )}
                      </DropdownMenuItem>
                    ))
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {/* Account menu */}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="flex items-center gap-2 hover-elevate max-w-[200px] flex-shrink min-w-0"
                  data-testid="button-user-menu"
                >
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`} alt={user.name} />
                    <AvatarFallback data-testid="avatar-fallback">
                      {user.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-sm min-w-0">
                    <p className="font-medium leading-none truncate" data-testid="text-user-name-header">{user.name}</p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64" data-testid="menu-user-dropdown">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-semibold text-foreground" data-testid="text-account-name">{user.name}</p>
                  {user.location ? (
                    <div className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span data-testid="text-user-location">{user.location.city}{user.location.state ? `, ${user.location.state}` : ""}</span>
                    </div>
                  ) : (
                    <div className="mt-2 text-xs text-muted-foreground">{homeText("addLocationForLocalResources", lang)}</div>
                  )}
                  {user.occupation && (
                    <div className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
                      <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span><span className="font-medium text-foreground">{homeText("occupation", lang)}:</span> <span data-testid="text-user-occupation">{user.occupation}</span></span>
                    </div>
                  )}
                </DropdownMenuLabel>
                {!user.location && onLocationClick && (
                  <DropdownMenuItem onClick={onLocationClick} data-testid="menu-item-add-location">
                    <MapPin className="mr-2 h-4 w-4" />
                    <span>{homeText("addLocation", lang)}</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onSettingsClick} data-testid="menu-item-settings">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>{t('settings', lang)}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onSignOut} data-testid="menu-item-sign-out">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>{t('signOut', lang)}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  )
}
import { useState } from "react"
import { useLocation } from "wouter"
import { useUser } from "@clerk/react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CountBadge } from "@/components/ui/count-badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Calendar, ExternalLink, Clock, MapPin, Plus, Loader2, Trash2, Download, Bell, BellOff } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { apiRequest } from "@/lib/queryClient"
import { useInterfaceCopy } from "@/lib/interface-language"

const eventTypeLabels: Record<string, string> = {
  "Community Meeting": "Reunión comunitaria", "Public Hearing": "Audiencia pública",
  "Town Hall": "Encuentro ciudadano", Election: "Elecciones", Deadline: "Fecha límite",
  "Government Meeting": "Reunión gubernamental", "Civic Awareness": "Concienciación cívica",
  "National Holiday": "Día festivo nacional", Other: "Otro",
}

interface CivicEvent {
  id: string
  title: string
  description: string | null
  date: string
  time: string | null
  location: string | null
  type: string
  url: string | null
  isNational: boolean | null
  createdBy: string | null
  createdAt: string | null
}

export default function CivicCalendar() {
  const [, setLocation] = useLocation()
  const { user: clerkUser } = useUser()
  const authUser = clerkUser ? { id: clerkUser.externalId ?? clerkUser.id } : null
  const { data: userProfile } = useQuery<{ language?: string }>({
    queryKey: ["/api/user/preferences", authUser?.id],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/user/preferences/${authUser!.id}`)
      return res.json()
    },
    enabled: !!authUser?.id,
  })
  const ui = useInterfaceCopy(userProfile?.language)
  const typeLabel = (type: string) => ui(type, eventTypeLabels[type] ?? type)
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [newEvent, setNewEvent] = useState({
    title: "",
    description: "",
    date: "",
    time: "",
    location: "",
    type: "Community Meeting",
    url: "",
  })

  const { data: events = [], isLoading } = useQuery<CivicEvent[]>({
    queryKey: ['/api/civic-events'],
  })

  const createMutation = useMutation({
    mutationFn: async (eventData: typeof newEvent) => {
      const res = await apiRequest('POST', '/api/civic-events', eventData)
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/civic-events'] })
      setAddDialogOpen(false)
      setNewEvent({ title: "", description: "", date: "", time: "", location: "", type: "Community Meeting", url: "" })
      toast({ title: ui("Event added to your civic calendar", "Evento añadido a tu calendario cívico") })
    },
    onError: () => {
      toast({ title: ui("Failed to add event", "No se pudo añadir el evento"), variant: "destructive" })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/civic-events/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/civic-events'] })
      toast({ title: ui("Event removed", "Evento eliminado") })
    },
  })

  const [notifiedEvents, setNotifiedEvents] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem("citizai-notified-events")
      return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch { return new Set() }
  })

  const requestNotification = async (event: CivicEvent) => {
    if (!("Notification" in window)) {
      toast({ title: ui("Your browser doesn't support notifications", "Tu navegador no admite notificaciones") })
      return
    }
    let perm = Notification.permission
    if (perm === "default") {
      perm = await Notification.requestPermission()
    }
    if (perm !== "granted") {
      toast({ title: ui("Notifications blocked", "Notificaciones bloqueadas"), description: ui("Enable notifications in your browser settings.", "Activa las notificaciones en la configuración de tu navegador.") })
      return
    }
    const newSet = new Set(notifiedEvents)
    if (newSet.has(event.id)) {
      newSet.delete(event.id)
      setNotifiedEvents(newSet)
      localStorage.setItem("citizai-notified-events", JSON.stringify([...newSet]))
      toast({ title: ui("Reminder removed", "Recordatorio eliminado") })
      return
    }
    // Schedule a notification 1 day before the event (if in the future)
    const eventDate = new Date(`${event.date}T${event.time || "09:00"}`)
    const now = new Date()
    const msUntil = eventDate.getTime() - now.getTime() - 86400000 // 1 day before
    if (msUntil > 0 && msUntil < 7 * 86400000) {
      setTimeout(() => {
        new Notification(`${ui("Civic reminder", "Recordatorio cívico")}: ${event.title}`, {
          body: `${ui("Tomorrow", "Mañana")}: ${event.date}${event.location ? ui(" at ", " en ") + event.location : ""}`,
          icon: "/favicon.ico",
        })
      }, msUntil)
      toast({ title: ui("Reminder set", "Recordatorio activado"), description: ui(`You'll be notified 1 day before "${event.title}"`, `Recibirás una notificación un día antes de "${event.title}"`) })
    } else {
      toast({ title: ui("Reminder saved", "Recordatorio guardado"), description: ui(`Reminder noted for "${event.title}"`, `Recordatorio registrado para "${event.title}"`) })
    }
    newSet.add(event.id)
    setNotifiedEvents(newSet)
    localStorage.setItem("citizai-notified-events", JSON.stringify([...newSet]))
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(userProfile?.language === "es" ? "es-US" : "en-US", {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    })
  }

  const [filterType, setFilterType] = useState<string | null>(null)

  const downloadIcs = (event: CivicEvent) => {
    const pad = (n: number) => String(n).padStart(2, "0")
    const d = new Date(event.date.slice(0, 10) + "T00:00:00Z")
    const stamp = event.date.slice(0, 10).replace(/-/g, "")
    d.setUTCDate(d.getUTCDate() + 1)
    const endStamp = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`
    const dtStamp = new Date().toISOString().replace(/[-:.]/g, "").slice(0, 15) + "Z"
    const uid = `${event.id}@citizai.app`
    const summary = event.title.replace(/,/g, "\\,")
    const desc = (event.description || "").replace(/,/g, "\\,").replace(/\n/g, "\\n")
    const loc = (event.location || "").replace(/,/g, "\\,")

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Citizai//Civic Calendar//EN",
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${stamp}`,
      `DTEND;VALUE=DATE:${endStamp}`,
      `SUMMARY:${summary}`,
      desc ? `DESCRIPTION:${desc}` : null,
      loc ? `LOCATION:${loc}` : null,
      event.url ? `URL:${event.url}` : null,
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .filter(Boolean)
      .join("\r\n")

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${event.title.replace(/\s+/g, "-").toLowerCase()}.ics`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: ui("Calendar file downloaded", "Archivo de calendario descargado"), description: ui("Open the .ics file to add to your calendar app.", "Abre el archivo .ics para añadirlo a tu aplicación de calendario.") })
  }

  const openGoogleCalendar = (event: CivicEvent) => {
    const pad = (n: number) => String(n).padStart(2, "0")
    const dateStr = event.date.slice(0, 10).replace(/-/g, "")
    const d = new Date(event.date.slice(0, 10) + "T00:00:00Z")
    d.setUTCDate(d.getUTCDate() + 1)
    const endDate = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: event.title,
      dates: `${dateStr}/${endDate}`,
      details: event.description || "",
      location: event.location || "",
    })
    window.open(`https://calendar.google.com/calendar/render?${params.toString()}`, "_blank")
  }

  const now = new Date()
  const allUpcoming = events.filter(e => new Date(e.date) >= now)
  const upcomingEvents = filterType ? allUpcoming.filter(e => e.type === filterType) : allUpcoming
  const pastEvents = events.filter(e => new Date(e.date) < now)

  // Unique event types for filtering
  const eventTypes = Array.from(new Set(allUpcoming.map(e => e.type))).sort()

  const daysUntil = (dateStr: string) => {
    const diff = Math.ceil((new Date(dateStr).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    if (diff === 0) return ui("Today", "Hoy")
    if (diff === 1) return ui("Tomorrow", "Mañana")
    if (diff < 7) return `${diff} ${ui("days", "días")}`
    if (diff < 30) return `${Math.ceil(diff / 7)} ${ui("wk", "sem.")}`
    if (diff < 365) return `${Math.ceil(diff / 30)} ${ui("mo", "meses")}`
    return `${Math.ceil(diff / 365)} ${ui("yr", "años")}`
  }

  const handleAddEvent = () => {
    if (!newEvent.title || !newEvent.date || !newEvent.type) {
      toast({ title: ui("Please fill in at least the title, date, and type", "Completa al menos el título, la fecha y el tipo"), variant: "destructive" })
      return
    }
    createMutation.mutate(newEvent)
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button aria-label={ui("Back", "Volver")} variant="ghost" size="icon" onClick={() => setLocation('/')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-foreground" />
              <h1 className="text-xl font-semibold">{ui("Civic calendar", "Calendario cívico")}</h1>
            </div>
          </div>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                {ui("ADD EVENT", "AÑADIR EVENTO")}
              </Button>
            </DialogTrigger>
            <DialogContent closeLabel={ui("Close", "Cerrar")}>
              <DialogHeader>
                <DialogTitle>{ui("Add civic event", "Añadir evento cívico")}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <Label htmlFor="event-title">{ui("Title", "Título")}</Label>
                  <Input
                    id="event-title"
                    value={newEvent.title}
                    onChange={e => setNewEvent(prev => ({ ...prev, title: e.target.value }))}
                    placeholder={ui("e.g. Town Hall Meeting", "Ej.: encuentro ciudadano")}
                  />
                </div>
                <div>
                  <Label htmlFor="event-description">{ui("Description (optional)", "Descripción (opcional)")}</Label>
                  <Input
                    id="event-description"
                    value={newEvent.description}
                    onChange={e => setNewEvent(prev => ({ ...prev, description: e.target.value }))}
                    placeholder={ui("Brief description of the event", "Breve descripción del evento")}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="event-date">{ui("Date", "Fecha")}</Label>
                    <Input
                      id="event-date"
                      type="date"
                      value={newEvent.date}
                      onChange={e => setNewEvent(prev => ({ ...prev, date: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="event-time">{ui("Time (optional)", "Hora (opcional)")}</Label>
                    <Input
                      id="event-time"
                      value={newEvent.time}
                      onChange={e => setNewEvent(prev => ({ ...prev, time: e.target.value }))}
                      placeholder={ui("e.g. 6:00 PM", "Ej.: 6:00 p. m.")}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="event-location">{ui("Location (optional)", "Ubicación (opcional)")}</Label>
                  <Input
                    id="event-location"
                    value={newEvent.location}
                    onChange={e => setNewEvent(prev => ({ ...prev, location: e.target.value }))}
                    placeholder={ui("e.g. City Hall", "Ej.: ayuntamiento")}
                  />
                </div>
                <div>
                  <Label htmlFor="event-type">{ui("Event Type", "Tipo de evento")}</Label>
                  <Select value={newEvent.type} onValueChange={v => setNewEvent(prev => ({ ...prev, type: v }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Community Meeting">{typeLabel("Community Meeting")}</SelectItem>
                      <SelectItem value="Public Hearing">{typeLabel("Public Hearing")}</SelectItem>
                      <SelectItem value="Town Hall">{typeLabel("Town Hall")}</SelectItem>
                      <SelectItem value="Election">{typeLabel("Election")}</SelectItem>
                      <SelectItem value="Deadline">{typeLabel("Deadline")}</SelectItem>
                      <SelectItem value="Government Meeting">{typeLabel("Government Meeting")}</SelectItem>
                      <SelectItem value="Civic Awareness">{typeLabel("Civic Awareness")}</SelectItem>
                      <SelectItem value="Other">{typeLabel("Other")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="event-url">{ui("Link (optional)", "Enlace (opcional)")}</Label>
                  <Input
                    id="event-url"
                    value={newEvent.url}
                    onChange={e => setNewEvent(prev => ({ ...prev, url: e.target.value }))}
                    placeholder="https://..."
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={handleAddEvent}
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  {ui("ADD EVENT", "AÑADIR EVENTO")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        {isLoading ? (
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-40" />
              </CardHeader>
              <CardContent className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="pl-4 pr-2 py-3 bg-muted/30 rounded-md space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <div className="flex gap-3">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                    <Skeleton className="h-6 w-24 rounded-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="grid gap-6">
            {/* Filter chips */}
            {eventTypes.length > 1 && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilterType(null)}
                  className={[
                    "px-3 py-1.5 rounded-full text-xs border transition-colors",
                    !filterType
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover-elevate",
                  ].join(" ")}
                >
                  {ui("All", "Todos")} ({allUpcoming.length})
                </button>
                {eventTypes.map((type) => (
                  <button
                    key={type}
                    onClick={() => setFilterType(filterType === type ? null : type)}
                    className={[
                      "px-3 py-1.5 rounded-full text-xs border transition-colors",
                      filterType === type
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover-elevate",
                    ].join(" ")}
                  >
                    {typeLabel(type)} ({allUpcoming.filter(e => e.type === type).length})
                  </button>
                ))}
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
                  <span>{ui("Upcoming events", "Próximos eventos")}</span>
                  <CountBadge count={upcomingEvents.length} showZero />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3" data-motion-list>
                {upcomingEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    {filterType ? ui(`No upcoming ${filterType} events.`, `No hay próximos eventos de tipo: ${typeLabel(filterType)}.`) : ui("No upcoming events. Add one to stay on top of civic dates.", "No hay próximos eventos. Añade uno para estar al tanto de las fechas cívicas.")}
                  </p>
                ) : (
                  upcomingEvents.map(event => (
                    <div key={event.id} className="p-3 bg-muted/30 rounded-md">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <h3 className="font-medium text-sm">{event.title}</h3>
                            <span className="text-xs font-semibold text-primary shrink-0">
                              {daysUntil(event.date)}
                            </span>
                          </div>
                          {event.description && (
                            <p className="text-xs text-muted-foreground mb-1">{event.description}</p>
                          )}
                          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(event.date)}
                            </span>
                            {event.time && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {event.time}
                              </span>
                            )}
                            {event.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {event.location}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="secondary" className="text-xs">{typeLabel(event.type)}</Badge>
                            {event.isNational && (
                              <Badge variant="outline" className="text-xs">{ui("National", "Nacional")}</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => requestNotification(event)}
                            title={notifiedEvents.has(event.id) ? ui("Remove reminder", "Eliminar recordatorio") : ui("Set browser reminder", "Activar recordatorio del navegador")}
                            className={notifiedEvents.has(event.id) ? "text-primary" : "text-muted-foreground"}
                          >
                            {notifiedEvents.has(event.id) ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => downloadIcs(event)}
                            title={ui("Add to calendar (.ics)", "Añadir al calendario (.ics)")}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openGoogleCalendar(event)}
                            title={ui("Add to Google Calendar", "Añadir a Google Calendar")}
                          >
                            <Calendar className="h-4 w-4" />
                          </Button>
                          {event.url && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => window.open(event.url!, '_blank')}
                              title={ui("Open official source", "Abrir fuente oficial")}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          )}
                          {event.createdBy === authUser?.id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteMutation.mutate(event.id)}
                              title={ui("Delete event", "Eliminar evento")}
                            >
                              <Trash2 className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {pastEvents.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>{ui("Past events", "Eventos anteriores")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {pastEvents.map(event => (
                      <div key={event.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50 opacity-60">
                        <div>
                          <p className="font-medium">{event.title}</p>
                          <p className="text-sm text-muted-foreground">{formatDate(event.date)}</p>
                        </div>
                        <Badge variant="secondary">{ui("Passed", "Finalizado")}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <span>Starter dates are informational, not personalized deadlines. Verify dates, times, and eligibility with the linked source and your state or local office before acting.</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  )
}

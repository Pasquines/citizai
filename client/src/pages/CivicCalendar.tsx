import { useState, useEffect } from "react"
import { useLocation } from "wouter"
import { useAuth } from "@/hooks/use-auth"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Calendar, ExternalLink, Clock, MapPin, Plus, Loader2, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { apiRequest } from "@/lib/queryClient"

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
  const { user: authUser } = useAuth()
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

  useEffect(() => {
    fetch('/api/civic-events/seed', { method: 'POST' }).catch(() => {})
  }, [])

  const createMutation = useMutation({
    mutationFn: async (eventData: typeof newEvent) => {
      const res = await apiRequest('POST', '/api/civic-events', eventData)
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/civic-events'] })
      setAddDialogOpen(false)
      setNewEvent({ title: "", description: "", date: "", time: "", location: "", type: "Community Meeting", url: "" })
      toast({ title: "Event added to your civic calendar" })
    },
    onError: () => {
      toast({ title: "Failed to add event", variant: "destructive" })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/civic-events/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/civic-events'] })
      toast({ title: "Event removed" })
    },
  })

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const now = new Date()
  const upcomingEvents = events.filter(e => new Date(e.date) >= now)
  const pastEvents = events.filter(e => new Date(e.date) < now)

  const handleAddEvent = () => {
    if (!newEvent.title || !newEvent.date || !newEvent.type) {
      toast({ title: "Please fill in at least the title, date, and type", variant: "destructive" })
      return
    }
    createMutation.mutate(newEvent)
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#0A3161]" />
              <h1 className="text-xl font-semibold">Civic calendar</h1>
            </div>
          </div>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                ADD EVENT
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add civic event</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <Label htmlFor="event-title">Title</Label>
                  <Input
                    id="event-title"
                    value={newEvent.title}
                    onChange={e => setNewEvent(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g. Town Hall Meeting"
                  />
                </div>
                <div>
                  <Label htmlFor="event-description">Description (optional)</Label>
                  <Input
                    id="event-description"
                    value={newEvent.description}
                    onChange={e => setNewEvent(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Brief description of the event"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="event-date">Date</Label>
                    <Input
                      id="event-date"
                      type="date"
                      value={newEvent.date}
                      onChange={e => setNewEvent(prev => ({ ...prev, date: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="event-time">Time (optional)</Label>
                    <Input
                      id="event-time"
                      value={newEvent.time}
                      onChange={e => setNewEvent(prev => ({ ...prev, time: e.target.value }))}
                      placeholder="e.g. 6:00 PM"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="event-location">Location (optional)</Label>
                  <Input
                    id="event-location"
                    value={newEvent.location}
                    onChange={e => setNewEvent(prev => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g. City Hall"
                  />
                </div>
                <div>
                  <Label htmlFor="event-type">Event Type</Label>
                  <Select value={newEvent.type} onValueChange={v => setNewEvent(prev => ({ ...prev, type: v }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Community Meeting">Community Meeting</SelectItem>
                      <SelectItem value="Public Hearing">Public Hearing</SelectItem>
                      <SelectItem value="Town Hall">Town Hall</SelectItem>
                      <SelectItem value="Election">Election</SelectItem>
                      <SelectItem value="Deadline">Deadline</SelectItem>
                      <SelectItem value="Government Meeting">Government Meeting</SelectItem>
                      <SelectItem value="Civic Awareness">Civic Awareness</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="event-url">Link (optional)</Label>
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
                  ADD EVENT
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
            <Card>
              <CardHeader>
                <CardTitle>Upcoming events</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {upcomingEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No upcoming events. Add one to stay on top of civic dates.
                  </p>
                ) : (
                  upcomingEvents.map(event => (
                    <div key={event.id} className="pl-4 pr-2 py-3 bg-muted/30 rounded-md">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium">{event.title}</h3>
                          {event.description && (
                            <p className="text-sm text-muted-foreground mt-0.5">{event.description}</p>
                          )}
                          <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-1">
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
                            <Badge variant="secondary">{event.type}</Badge>
                            {event.isNational && (
                              <Badge variant="outline">National</Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {event.url && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => window.open(event.url!, '_blank')}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          )}
                          {event.createdBy === authUser?.id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteMutation.mutate(event.id)}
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
                  <CardTitle>Past events</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {pastEvents.map(event => (
                      <div key={event.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50 opacity-60">
                        <div>
                          <p className="font-medium">{event.title}</p>
                          <p className="text-sm text-muted-foreground">{formatDate(event.date)}</p>
                        </div>
                        <Badge variant="secondary">Passed</Badge>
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
                  <span>Stay informed about government meetings, elections, and civic events in your area.</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  )
}

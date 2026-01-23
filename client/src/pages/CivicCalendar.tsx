import { useLocation } from "wouter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Calendar, ExternalLink, Clock, MapPin } from "lucide-react"

const upcomingEvents = [
  {
    id: "1",
    title: "Municipal Assembly Public Hearing",
    date: "2025-01-28",
    time: "6:00 PM",
    location: "City Hall",
    type: "Public Hearing",
    url: "https://www.pr.gov"
  },
  {
    id: "2", 
    title: "Town Hall: Infrastructure Updates",
    date: "2025-02-05",
    time: "7:00 PM",
    location: "Community Center",
    type: "Town Hall",
    url: "https://www.pr.gov"
  },
  {
    id: "3",
    title: "Budget Review Session",
    date: "2025-02-12",
    time: "5:30 PM",
    location: "Municipal Building",
    type: "Government Meeting",
    url: "https://www.pr.gov"
  }
]

const importantDates = [
  { date: "November 5, 2024", event: "General Election Day", passed: true },
  { date: "April 15, 2025", event: "Tax Filing Deadline", passed: false },
  { date: "November 4, 2025", event: "Municipal Elections", passed: false }
]

export default function CivicCalendar() {
  const [, setLocation] = useLocation()

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card px-6 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#0A3161]" />
            <h1 className="text-xl font-semibold">Civic Calendar</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-4xl">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Events</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {upcomingEvents.map(event => (
                <div key={event.id} className="pl-4 py-2 bg-muted/30 rounded-md">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-medium">{event.title}</h3>
                      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(event.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {event.time}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {event.location}
                        </span>
                      </div>
                      <Badge variant="secondary" className="mt-2">{event.type}</Badge>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(event.url, '_blank')}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Important Dates</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {importantDates.map((item, index) => (
                  <div 
                    key={index} 
                    className={`flex items-center justify-between p-3 rounded-md ${
                      item.passed ? 'bg-muted/50 opacity-60' : 'bg-[#0A3161]/5'
                    }`}
                  >
                    <div>
                      <p className="font-medium">{item.event}</p>
                      <p className="text-sm text-muted-foreground">{item.date}</p>
                    </div>
                    {item.passed ? (
                      <Badge variant="secondary">Passed</Badge>
                    ) : (
                      <Badge variant="default">Upcoming</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>Stay informed about local government meetings and civic events in your area.</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

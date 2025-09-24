import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { UserCheck, MapPin, Phone, Mail, ExternalLink } from "lucide-react"

interface Official {
  name: string
  title: string
  party?: string
  phone?: string
  email?: string
  website?: string
  photoUrl?: string
}

interface FindOfficialsModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
}

export default function FindOfficialsModal({ isOpen, onClose, userLocation }: FindOfficialsModalProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [officials, setOfficials] = useState<Official[]>([])
  const [error, setError] = useState<string | null>(null)

  const loadOfficials = async () => {
    if (!userLocation) {
      setError("Location not available")
      setIsLoading(false)
      return
    }
    
    setIsLoading(true)
    setError(null)
    
    try {
      // TODO: Implement actual API call to Google Civic Information API
      // For now, show mock data based on user location
      setTimeout(() => {
        setOfficials([
          {
            name: "Jenniffer González-Colón",
            title: "Resident Commissioner (Non-voting)",
            party: "Republican",
            phone: "(202) 225-2615",
            email: "jenniffer.gonzalez-colon@mail.house.gov",
            website: "https://gonzalez-colon.house.gov"
          },
          {
            name: "Pedro Pierluisi", 
            title: "Governor of Puerto Rico",
            party: "New Progressive Party",
            phone: "(787) 721-7000",
            email: "info@fortaleza.pr.gov",
            website: "https://www.fortaleza.pr.gov"
          },
          {
            name: "Miguel Romero",
            title: "Mayor of San Juan",
            party: "Popular Democratic Party",
            phone: "(787) 480-2000",
            email: "alcalde@sanjuan.pr.gov",
            website: "https://www.sanjuan.pr.gov"
          }
        ])
        setIsLoading(false)
      }, 1000)
    } catch (err) {
      setError("Failed to load officials. Please try again.")
      setIsLoading(false)
    }
  }

  // Load officials when modal opens
  useEffect(() => {
    if (isOpen && userLocation) {
      loadOfficials()
    }
  }, [isOpen, userLocation])

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="modal-find-officials">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-primary" />
            Your Officials
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* User Location Info */}
          {userLocation && (
            <Card className="bg-muted/30">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>Showing officials for: {userLocation.city}, {userLocation.state}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {error && (
            <div className="p-4 border border-destructive/20 bg-destructive/10 rounded-md">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Officials List */}
          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-muted-foreground">Loading your representatives...</div>
            </div>
          ) : officials.length > 0 ? (
            <div className="space-y-4">
              <h3 className="font-semibold">Your Representatives</h3>
              
              <div className="grid gap-4">
                {officials.map((official, index) => (
                  <Card key={index}>
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg" data-testid={`official-name-${index}`}>
                            {official.name}
                          </CardTitle>
                          <p className="text-muted-foreground" data-testid={`official-title-${index}`}>
                            {official.title}
                          </p>
                        </div>
                        {official.party && (
                          <Badge variant="secondary" data-testid={`official-party-${index}`}>
                            {official.party}
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {official.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <a 
                              href={`tel:${official.phone}`}
                              className="text-sm text-primary hover:underline"
                              data-testid={`official-phone-${index}`}
                            >
                              {official.phone}
                            </a>
                          </div>
                        )}
                        {official.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <a 
                              href={`mailto:${official.email}`}
                              className="text-sm text-primary hover:underline"
                              data-testid={`official-email-${index}`}
                            >
                              Contact
                            </a>
                          </div>
                        )}
                        {official.website && (
                          <div className="flex items-center gap-2">
                            <ExternalLink className="h-4 w-4 text-muted-foreground" />
                            <a 
                              href={official.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline"
                              data-testid={`official-website-${index}`}
                            >
                              Website
                            </a>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            !isLoading && (
              <div className="text-center py-8 text-muted-foreground">
                Unable to load representatives for your location.
              </div>
            )
          )}
        </div>

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { UserCheck, MapPin, Phone, Mail, ExternalLink, Search } from "lucide-react"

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
}

export default function FindOfficialsModal({ isOpen, onClose }: FindOfficialsModalProps) {
  const [address, setAddress] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [officials, setOfficials] = useState<Official[]>([])
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async () => {
    if (!address.trim()) return
    
    setIsLoading(true)
    setError(null)
    
    try {
      // TODO: Implement actual API call to Google Civic Information API
      // For now, show mock data
      setTimeout(() => {
        setOfficials([
          {
            name: "Nancy Pelosi",
            title: "U.S. Representative, 11th District",
            party: "Democratic",
            phone: "(415) 556-4862",
            email: "sf.nancy@mail.house.gov",
            website: "https://pelosi.house.gov"
          },
          {
            name: "Dianne Feinstein", 
            title: "U.S. Senator",
            party: "Democratic",
            phone: "(415) 393-0707",
            email: "senator@feinstein.senate.gov",
            website: "https://feinstein.senate.gov"
          },
          {
            name: "London Breed",
            title: "Mayor of San Francisco",
            party: "Nonpartisan",
            phone: "(415) 554-6141",
            email: "mayorlondonbreed@sfgov.org",
            website: "https://sfmayor.org"
          }
        ])
        setIsLoading(false)
      }, 1000)
    } catch (err) {
      setError("Failed to find officials. Please try again.")
      setIsLoading(false)
    }
  }

  const handleReset = () => {
    setAddress("")
    setOfficials([])
    setError(null)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="modal-find-officials">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-primary" />
            Find Your Officials
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Search Section */}
          <div className="space-y-3">
            <Label htmlFor="address">Enter your address to find your representatives</Label>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="address"
                  placeholder="e.g., 1600 Pennsylvania Avenue, Washington, DC 20500"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                  data-testid="input-address"
                />
              </div>
              <Button 
                onClick={handleSearch}
                disabled={!address.trim() || isLoading}
                data-testid="button-search-officials"
              >
                <Search className="h-4 w-4 mr-2" />
                {isLoading ? "Finding..." : "Search"}
              </Button>
            </div>
          </div>

          {error && (
            <div className="p-4 border border-destructive/20 bg-destructive/10 rounded-md">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Results Section */}
          {officials.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Your Representatives</h3>
                <Button variant="outline" size="sm" onClick={handleReset}>
                  New Search
                </Button>
              </div>
              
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
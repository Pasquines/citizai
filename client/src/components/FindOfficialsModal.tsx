import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { UserCheck, MapPin, Phone, ExternalLink, Search, Building, Globe } from "lucide-react"

interface FindOfficialsModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
}

const lookupTools = [
  {
    name: "USA.gov Representative Lookup",
    description: "Find your federal, state, and local elected officials",
    url: "https://www.usa.gov/elected-officials",
    icon: Building
  },
  {
    name: "Vote Smart",
    description: "Detailed information on candidates and elected officials",
    url: "https://justfacts.votesmart.org/officials",
    icon: Search
  },
  {
    name: "Congress.gov",
    description: "Find your senators and representatives in Congress",
    url: "https://www.congress.gov/members/find-your-member",
    icon: Globe
  }
]

const prOfficials = [
  {
    name: "Jenniffer González-Colón",
    title: "Resident Commissioner (Non-voting member of U.S. House)",
    party: "Republican / New Progressive",
    phone: "(202) 225-2615",
    website: "https://gonzalez-colon.house.gov"
  },
  {
    name: "Pedro Pierluisi", 
    title: "Governor of Puerto Rico",
    party: "New Progressive Party",
    phone: "(787) 721-7000",
    website: "https://www.fortaleza.pr.gov"
  }
]

export default function FindOfficialsModal({ isOpen, onClose, userLocation }: FindOfficialsModalProps) {
  const isPuertoRico = userLocation?.state?.toLowerCase().includes('puerto rico') || 
                       userLocation?.state?.toLowerCase() === 'pr'

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="modal-find-officials">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-[#0A3161]" />
            Find Your Elected Officials
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {userLocation && (
            <Card className="bg-muted/30">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>Your location: {userLocation.city}, {userLocation.state}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {isPuertoRico && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Puerto Rico Officials</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {prOfficials.map((official, index) => (
                  <div key={index} className="pl-4 py-2 bg-muted/30 rounded-md">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-medium">{official.name}</h3>
                        <p className="text-sm text-muted-foreground">{official.title}</p>
                        <Badge variant="secondary" className="mt-1">{official.party}</Badge>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(`tel:${official.phone}`, '_self')}
                        >
                          <Phone className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(official.website, '_blank')}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                
                <div className="pt-2">
                  <Button
                    className="w-full"
                    onClick={() => window.open('https://senado.pr.gov/Pages/Senadores.aspx', '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View PR Senate Members
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Official Lookup Tools</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground mb-4">
                Use these official resources to find detailed information about your representatives:
              </p>
              
              {lookupTools.map((tool, index) => (
                <a
                  key={index}
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 rounded-md border hover-elevate"
                >
                  <div className="flex items-center gap-3">
                    <tool.icon className="h-5 w-5 text-[#0A3161]" />
                    <div>
                      <p className="font-medium">{tool.name}</p>
                      <p className="text-sm text-muted-foreground">{tool.description}</p>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </a>
              ))}
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm">
                <UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>Enter your address in any of these tools to find your specific representatives at federal, state, and local levels.</span>
              </div>
            </CardContent>
          </Card>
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

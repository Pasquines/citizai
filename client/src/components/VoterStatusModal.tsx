import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Vote, CheckCircle, AlertCircle, ExternalLink, MapPin, Calendar, Search } from "lucide-react"

interface VoterStatusModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
}

const stateVoterResources: Record<string, { registration: string; lookup: string; office: string }> = {
  "Puerto Rico": {
    registration: "https://ceepur.org/es-pr/Pages/Inscripcion-de-Electores.aspx",
    lookup: "https://ceepur.org/es-pr/Pages/PortadaElector.aspx",
    office: "https://ceepur.org/"
  },
  "California": {
    registration: "https://registertovote.ca.gov/",
    lookup: "https://voterstatus.sos.ca.gov/",
    office: "https://www.sos.ca.gov/elections"
  },
  "New York": {
    registration: "https://www.elections.ny.gov/VotingRegister.html",
    lookup: "https://voterlookup.elections.ny.gov/",
    office: "https://www.elections.ny.gov/"
  },
  "Texas": {
    registration: "https://www.votetexas.gov/register-to-vote/",
    lookup: "https://teamrv-mvp.sos.texas.gov/MVP/mvp.do",
    office: "https://www.sos.state.tx.us/elections/"
  },
  "Florida": {
    registration: "https://registertovoteflorida.gov/",
    lookup: "https://registration.elections.myflorida.com/CheckVoterStatus",
    office: "https://dos.myflorida.com/elections/"
  }
}

const upcomingElections = [
  { name: "2025 Municipal Elections", date: "November 4, 2025", type: "Local" },
  { name: "2026 Midterm Elections", date: "November 3, 2026", type: "Federal" }
]

export default function VoterStatusModal({ isOpen, onClose, userLocation }: VoterStatusModalProps) {
  const state = userLocation?.state || ""
  const resources = stateVoterResources[state] || {
    registration: "https://vote.gov/register",
    lookup: "https://www.vote.org/am-i-registered-to-vote/",
    office: "https://www.usa.gov/election-office"
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="modal-voter-status">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Vote className="h-5 w-5 text-primary" />
            Voter registration & status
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                {state ? `Voter Resources for ${state}` : 'Voter Resources'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                className="w-full"
                onClick={() => window.open(resources.lookup, '_blank')}
                data-testid="button-check-status"
              >
                <Search className="h-4 w-4 mr-2" />
                CHECK YOUR REGISTRATION STATUS
              </Button>
              
              <div className="grid gap-3">
                <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                  <span className="font-medium">Register to Vote</span>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.open(resources.registration, '_blank')}
                    data-testid="button-register"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Register
                  </Button>
                </div>
                <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                  <span className="font-medium">Election Office</span>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.open(resources.office, '_blank')}
                    data-testid="button-election-office"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Visit
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Upcoming Elections
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {upcomingElections.map((election, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium" data-testid={`election-name-${index}`}>
                        {election.name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {election.date}
                      </div>
                    </div>
                    <Badge variant="secondary" data-testid={`election-type-${index}`}>
                      {election.type}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
            <CardContent className="pt-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="space-y-2 text-sm">
                  <p className="font-medium">Important Reminders:</p>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>Registration deadlines vary by state - check early</li>
                    <li>Update your registration if you've moved</li>
                    <li>Verify your polling location before election day</li>
                    <li>Bring valid ID if required by your state</li>
                  </ul>
                </div>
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

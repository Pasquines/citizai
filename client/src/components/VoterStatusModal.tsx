import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Vote, CheckCircle, AlertCircle, ExternalLink, MapPin, Calendar } from "lucide-react"

interface VoterStatusModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
}

export default function VoterStatusModal({ isOpen, onClose, userLocation }: VoterStatusModalProps) {
  const [zipCode, setZipCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [statusInfo, setStatusInfo] = useState<any>(null)

  const getStateRegistrationUrl = (state: string) => {
    // Mock database mapping - TODO: implement Google Sheets integration
    const stateUrls: Record<string, string> = {
      "California": "https://registertovote.ca.gov/",
      "New York": "https://www.elections.ny.gov/VotingRegister.html",
      "Texas": "https://www.votetexas.gov/register-to-vote/",
      "Florida": "https://registertovoteflorida.gov/",
      // Add more states as needed
    }
    return stateUrls[state] || "https://www.vote.gov/"
  }

  const handleCheckStatus = async () => {
    if (!zipCode.trim()) return
    
    setIsLoading(true)
    
    try {
      // TODO: Implement actual voter status check
      // For now, show mock data based on user location
      setTimeout(() => {
        const state = userLocation?.state || "California"
        setStatusInfo({
          state: state,
          registrationUrl: getStateRegistrationUrl(state),
          electionOfficeUrl: `https://www.${state.toLowerCase().replace(/\s+/g, '')}.gov/elections`,
          upcomingElections: [
            {
              name: "General Election",
              date: "November 5, 2024",
              type: "Federal"
            },
            {
              name: "Local Municipal Election", 
              date: "March 5, 2024",
              type: "Local"
            }
          ]
        })
        setIsLoading(false)
      }, 1000)
    } catch (err) {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="modal-voter-status">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Vote className="h-5 w-5 text-primary" />
            Check Voter Registration Status
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Location Info */}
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

          {/* ZIP Code Input */}
          <div className="space-y-3">
            <Label htmlFor="zipcode">Confirm your ZIP code to get accurate information</Label>
            <div className="flex gap-2">
              <Input
                id="zipcode"
                placeholder="e.g., 94102"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCheckStatus()}
                data-testid="input-zipcode"
                maxLength={5}
              />
              <Button 
                onClick={handleCheckStatus}
                disabled={!zipCode.trim() || isLoading}
                data-testid="button-check-status"
              >
                {isLoading ? "Checking..." : "Check Status"}
              </Button>
            </div>
          </div>

          {/* Status Results */}
          {statusInfo && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    Registration Resources for {statusInfo.state}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Register to Vote:</span>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => window.open(statusInfo.registrationUrl, '_blank')}
                        data-testid="button-register"
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Register Online
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Election Office:</span>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => window.open(statusInfo.electionOfficeUrl, '_blank')}
                        data-testid="button-election-office"
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Visit Office
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Upcoming Elections */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary" />
                    Upcoming Elections
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {statusInfo.upcomingElections.map((election: any, index: number) => (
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

              {/* Important Notes */}
              <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
                <CardContent className="pt-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                    <div className="space-y-2 text-sm">
                      <p className="font-medium">Important Notes:</p>
                      <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                        <li>Registration deadlines vary by state</li>
                        <li>Some states offer same-day registration</li>
                        <li>Verify your registration status regularly</li>
                        <li>Update your registration if you move</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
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
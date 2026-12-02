import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Vote, CheckCircle, AlertCircle, ExternalLink, MapPin, Search } from "lucide-react"

interface VoterStatusModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
}

type VoterLinks = { place: string; match: RegExp[]; registration: string; lookup: string; office: string }

// Each link is the official page or one that page links to, checked Dec. 2, 2026.
// vote.gov/register/<place> is the federal guide, which links each election office.
const voterLinks: VoterLinks[] = [
  { place: "Puerto Rico", match: [/puerto rico/i, /\bPR\b/], registration: "https://vote.gov/register/puerto-rico", lookup: "https://consulta.ceepur.org", office: "https://ceepur.org" },
  { place: "US Virgin Islands", match: [/virgin islands/i, /\b(USVI|VI)\b/], registration: "https://vivote.gov/voters/register-to-vote/", lookup: "https://app.vivote.gov/lookup", office: "https://vivote.gov" },
  { place: "Guam", match: [/\bguam\b/i, /\bGU\b/], registration: "https://vote.gov/register/guam", lookup: "https://vote.gov/register/guam#check-your-registration", office: "https://gec.guam.gov" },
  { place: "Northern Mariana Islands", match: [/mariana/i, /\b(CNMI|MP)\b/], registration: "https://vote.gov/register/northern-mariana-islands", lookup: "https://www.votecnmi.gov.mp/voter/are-you-a-registered-voter.php", office: "https://www.votecnmi.gov.mp" },
  { place: "American Samoa", match: [/american samoa/i, /\bAS\b/], registration: "https://vote.gov/register/american-samoa", lookup: "https://vote.gov/register/american-samoa#check-your-registration", office: "https://www.aselectionoffice.gov/registration" },
  { place: "District of Columbia", match: [/district of columbia|washington,? d\.?c\b/i, /\bDC\b/], registration: "https://www.dcboe.org/voters/register-to-vote/register-update-voter-registration", lookup: "https://apps.dcboe.org/VRS", office: "https://www.dcboe.org" },
  { place: "Maryland", match: [/maryland/i, /\bMD\b/], registration: "https://voterservices.elections.maryland.gov/OnlineVoterRegistration", lookup: "https://voterservices.elections.maryland.gov/VoterSearch", office: "https://elections.maryland.gov" },
  { place: "Virginia", match: [/(?<!west )virginia/i, /\bVA\b/], registration: "https://www.elections.virginia.gov/registration/how-to-register/", lookup: "https://www.elections.virginia.gov/registration/view-your-info/", office: "https://www.elections.virginia.gov" },
]

const defaultLinks = { registration: "https://vote.gov", lookup: "https://www.nass.org/can-I-vote", office: "https://vote.gov" }

export function voterLinksFor(state: string) {
  return voterLinks.find(links => links.match.some(pattern => pattern.test(state)))
}

export default function VoterStatusModal({ isOpen, onClose, userLocation }: VoterStatusModalProps) {
  const state = userLocation?.state || ""
  const local = voterLinksFor(state)
  const resources = local ?? defaultLinks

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
                {local ? `Voter resources for ${local.place}` : "Voter resources"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                className="w-full"
                onClick={() => window.open(resources.lookup, "_blank", "noopener,noreferrer")}
                data-testid="button-check-status"
              >
                <Search className="h-4 w-4 mr-2" />
                Check your registration status
              </Button>

              <div className="grid gap-3">
                <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                  <span className="font-medium">Register to vote</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(resources.registration, "_blank", "noopener,noreferrer")}
                    data-testid="button-register"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Register
                  </Button>
                </div>
                <div className="flex items-center justify-between p-3 rounded-md bg-muted/50">
                  <span className="font-medium">Election office</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(resources.office, "_blank", "noopener,noreferrer")}
                    data-testid="button-election-office"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Visit
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
            <CardContent className="pt-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5" />
                <div className="space-y-2 text-sm">
                  <p className="font-medium">Important reminders:</p>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>Registration deadlines vary — check early</li>
                    <li>Update your registration if you have moved</li>
                    <li>Verify your polling location before election day</li>
                    <li>Bring valid ID if required in your jurisdiction</li>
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

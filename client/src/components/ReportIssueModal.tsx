import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertTriangle, Phone, ExternalLink, MapPin, Clock, HelpCircle } from "lucide-react"

interface ReportIssueModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
}

export default function ReportIssueModal({ isOpen, onClose, userLocation }: ReportIssueModalProps) {
  const [issueType, setIssueType] = useState("")
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [reportingGuidance, setReportingGuidance] = useState<any>(null)

  const issueTypes = [
    "Road/Infrastructure",
    "Public Safety",
    "Environmental",
    "Public Transportation",
    "Utilities (Water/Power)",
    "Sanitation/Waste",
    "Parks/Recreation",
    "Housing/Zoning",
    "Noise Complaint",
    "Other"
  ]

  const handleAnalyze = async () => {
    if (!issueType || !description.trim()) return

    setIsAnalyzing(true)
    
    try {
      const response = await fetch('/api/civic/report-guidance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issueType,
          description: description.trim(),
          location: location.trim() || undefined,
          userLocation
        })
      })

      if (response.ok) {
        const data = await response.json()
        setReportingGuidance(data.guidance)
      } else {
        setReportingGuidance({
          priority: issueType.includes("Safety") ? "High" : "Medium",
          contacts: [
            {
              name: "Puerto Rico 311",
              phone: "311",
              website: "https://www.pr.gov",
              description: "Report non-emergency government services issues"
            }
          ],
          onlineReporting: {
            available: true,
            url: "https://www.pr.gov/Pages/Servicios.aspx",
            description: "Submit reports online through Puerto Rico government services"
          },
          expectedTimeframe: "3-5 business days for initial response",
          tips: [
            "Take photos if possible to document the issue",
            "Include specific location details and landmarks"
          ]
        })
      }
    } catch (error) {
      console.error('Failed to get guidance:', error)
      setReportingGuidance({
        priority: "Medium",
        contacts: [
          {
            name: "Puerto Rico 311",
            phone: "311",
            website: "https://www.pr.gov",
            description: "Report non-emergency government services issues"
          }
        ],
        onlineReporting: {
          available: true,
          url: "https://www.pr.gov/Pages/Servicios.aspx",
          description: "Submit reports online"
        },
        expectedTimeframe: "3-5 business days",
        tips: ["Take photos to document the issue"]
      })
    }
    
    setIsAnalyzing(false)
  }

  const handleReset = () => {
    setIssueType("")
    setDescription("")
    setLocation("")
    setReportingGuidance(null)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto" data-testid="modal-report-issue">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-primary" />
            Report a Community Issue
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* User Location */}
          {userLocation && (
            <Card className="bg-muted/30">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>Your area: {userLocation.city}, {userLocation.state}</span>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Issue Details Form */}
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="issue-type">What type of issue would you like to report?</Label>
              <Select value={issueType} onValueChange={setIssueType}>
                <SelectTrigger data-testid="select-issue-type">
                  <SelectValue placeholder="Select an issue type..." />
                </SelectTrigger>
                <SelectContent>
                  {issueTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Describe the issue</Label>
              <Textarea
                id="description"
                placeholder="Please provide as much detail as possible about what you've observed..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                data-testid="textarea-description"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Specific location (Optional)</Label>
              <Input
                id="location"
                placeholder="e.g., Corner of Main St and 1st Ave, in front of City Hall..."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                data-testid="input-location"
              />
            </div>

            <Button 
              onClick={handleAnalyze}
              disabled={!issueType || !description.trim() || isAnalyzing}
              className="w-full"
              data-testid="button-analyze"
            >
              <HelpCircle className="h-4 w-4 mr-2" />
              {isAnalyzing ? "Analyzing..." : "Get Reporting Guidance"}
            </Button>
          </div>

          {/* Reporting Guidance Results */}
          {reportingGuidance && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-lg">How to Report This Issue</h3>
                <Badge 
                  variant={reportingGuidance.priority === 'High' ? 'destructive' : 'secondary'}
                  data-testid="badge-priority"
                >
                  {reportingGuidance.priority} Priority
                </Badge>
              </div>

              {/* Online Reporting */}
              {reportingGuidance.onlineReporting.available && (
                <Card className="border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <ExternalLink className="h-5 w-5 text-green-600 dark:text-green-400" />
                      Recommended: Online Reporting
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3">
                      {reportingGuidance.onlineReporting.description}
                    </p>
                    <Button 
                      onClick={() => window.open(reportingGuidance.onlineReporting.url, '_blank')}
                      className="w-full"
                      data-testid="button-report-online"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Report Online Now
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Phone className="h-5 w-5 text-primary" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {reportingGuidance.contacts.map((contact: any, index: number) => (
                    <div key={index} className="border-l-4 border-primary pl-4">
                      <div className="font-medium" data-testid={`contact-name-${index}`}>
                        {contact.name}
                      </div>
                      <div className="text-sm text-muted-foreground mb-2">
                        {contact.description}
                      </div>
                      <div className="flex gap-4 text-sm">
                        <a 
                          href={`tel:${contact.phone}`}
                          className="text-primary hover:underline"
                          data-testid={`contact-phone-${index}`}
                        >
                          📞 {contact.phone}
                        </a>
                        <a 
                          href={contact.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                          data-testid={`contact-website-${index}`}
                        >
                          🌐 Website
                        </a>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Timeline */}
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">Expected Response Time:</span>
                    <span data-testid="expected-timeframe">{reportingGuidance.expectedTimeframe}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Tips */}
              <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Helpful Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm">
                    {reportingGuidance.tips.map((tip: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-blue-600 dark:text-blue-400 mt-0.5">•</span>
                        <span data-testid={`tip-${index}`}>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        <div className="flex justify-between pt-4">
          {reportingGuidance && (
            <Button variant="outline" onClick={handleReset}>
              Report Another Issue
            </Button>
          )}
          <Button variant="outline" onClick={onClose} className="ml-auto">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
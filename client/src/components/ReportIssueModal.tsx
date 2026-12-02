import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent } from "@/components/ui/card"
import { AlertTriangle, MapPin, Save, CheckCircle, Zap } from "lucide-react"
import { Link } from "wouter"
import { useToast } from "@/hooks/use-toast"
import { queryClient } from "@/lib/queryClient"
import { apiRequest } from "@/lib/queryClient"

interface ReportIssueModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
  userId?: string
}

export default function ReportIssueModal({ isOpen, onClose, userLocation, userId }: ReportIssueModalProps) {
  const [issueType, setIssueType] = useState("")
  const [description, setDescription] = useState("")
  const [location, setLocation] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const { toast } = useToast()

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

  const handleSave = async () => {
    if (!userId || !issueType || !description.trim()) return
    setIsSaving(true)
    try {
      const res = await apiRequest('POST', `/api/user/${userId}/reports`, {
          issueType,
          description: description.trim(),
          location: location.trim() || undefined,
          status: 'submitted',
      })
      if (!res.ok) throw new Error('Failed to save')
      setSaved(true)
      queryClient.invalidateQueries({ queryKey: ['/api/user', userId, 'reports'] })
      toast({ title: "Report saved", description: "Your issue report has been saved to My actions." })
    } catch {
      toast({ title: "Could not save report", variant: "destructive" })
    }
    setIsSaving(false)
  }

  const handleReset = () => {
    setIssueType("")
    setDescription("")
    setLocation("")
    setSaved(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto" data-testid="modal-report-issue">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-primary" />
            Log a community issue
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {userLocation && (
            <Card className="bg-muted/30">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>Your area: {[userLocation.city, userLocation.state].filter(Boolean).join(", ")}</span>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="issue-type">What type of issue is it?</Label>
              <Select value={issueType} onValueChange={(v) => { setIssueType(v); setSaved(false) }}>
                <SelectTrigger id="issue-type" data-testid="select-issue-type">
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
              {issueType === "Utilities (Water/Power)" && (
                <Link
                  href="/resources?tab=community&tool=PowerOutageGuide"
                  onClick={onClose}
                  className="inline-flex min-h-11 items-center gap-2 text-sm text-[#0A3161] underline underline-offset-4 dark:text-blue-300"
                  data-testid="link-power-outage-guide"
                >
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  Power outage? How to report it to your utility
                </Link>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Describe the issue</Label>
              <Textarea
                id="description"
                placeholder="Please provide as much detail as possible about what you've observed..."
                value={description}
                onChange={(e) => { setDescription(e.target.value); setSaved(false) }}
                rows={4}
                data-testid="textarea-description"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Specific location (optional)</Label>
              <Input
                id="location"
                placeholder="e.g., Corner of Main St and 1st Ave, in front of City Hall..."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                data-testid="input-location"
              />
            </div>

          </div>

          <p className="text-sm text-muted-foreground">
            Citizai keeps this report for you. It doesn't send it anywhere: contact your local government or utility to report it officially.
          </p>

          {userId ? (
            <div className="flex items-center gap-3 rounded-md bg-muted/40 p-3">
              {saved ? (
                <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400" role="status" data-testid="report-saved-indicator">
                  <CheckCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Saved to My actions</span>
                </div>
              ) : (
                <>
                  <p className="flex-1 text-sm text-muted-foreground">Save this report to track it in My actions.</p>
                  <Button
                    onClick={handleSave}
                    disabled={!issueType || !description.trim() || isSaving}
                    data-testid="button-save-report"
                  >
                    <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                    {isSaving ? "Saving..." : "Save report"}
                  </Button>
                </>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Sign in to save reports.</p>
          )}
        </div>

        <div className="flex justify-between pt-4">
          {saved && (
            <Button variant="outline" onClick={handleReset}>
              Report another issue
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

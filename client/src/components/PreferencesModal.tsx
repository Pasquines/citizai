import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { MapPin, Heart, Rss, Save } from "lucide-react"

interface UserPreferences {
  location: string
  interests: string[]
  sources: string[]
}

interface PreferencesModalProps {
  isOpen: boolean
  onClose: () => void
  preferences: UserPreferences
  availableSources?: Array<{ id: string; name: string; description?: string }>
  onSave?: (preferences: UserPreferences) => void
}

const INTEREST_OPTIONS = [
  "Education",
  "Transportation", 
  "Environment",
  "Healthcare",
  "Housing",
  "Public Safety",
  "Economy",
  "Technology",
  "Community Development",
  "Arts & Culture"
]

export default function PreferencesModal({ 
  isOpen, 
  onClose, 
  preferences, 
  availableSources = [],
  onSave 
}: PreferencesModalProps) {
  const [localPreferences, setLocalPreferences] = useState<UserPreferences>(preferences)
  const [isSaving, setIsSaving] = useState(false)

  const handleInterestToggle = (interest: string) => {
    setLocalPreferences(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }))
  }

  const handleSourceToggle = (sourceId: string) => {
    setLocalPreferences(prev => ({
      ...prev,
      sources: prev.sources.includes(sourceId)
        ? prev.sources.filter(s => s !== sourceId)
        : [...prev.sources, sourceId]
    }))
  }

  const handleSave = async () => {
    setIsSaving(true)
    await onSave?.(localPreferences)
    setIsSaving(false)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="modal-preferences">
        <DialogHeader>
          <DialogTitle>Update Your Preferences</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Location Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-primary" />
              <h3 className="font-medium">Location</h3>
            </div>
            <div className="space-y-2">
              <Label htmlFor="location-pref">City, State or ZIP Code</Label>
              <Input
                id="location-pref"
                placeholder="e.g., San Francisco, CA or 94102"
                value={localPreferences.location}
                onChange={(e) => setLocalPreferences(prev => ({ 
                  ...prev, 
                  location: e.target.value 
                }))}
                data-testid="input-location-pref"
              />
            </div>
          </div>

          <Separator />

          {/* Interests Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Heart className="h-5 w-5 text-primary" />
              <h3 className="font-medium">Topics of Interest</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {INTEREST_OPTIONS.map((interest) => (
                <div key={interest} className="flex items-center space-x-2">
                  <Checkbox
                    id={`pref-interest-${interest}`}
                    checked={localPreferences.interests.includes(interest)}
                    onCheckedChange={() => handleInterestToggle(interest)}
                    data-testid={`checkbox-pref-interest-${interest.toLowerCase()}`}
                  />
                  <Label 
                    htmlFor={`pref-interest-${interest}`}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {interest}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Sources Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Rss className="h-5 w-5 text-primary" />
              <h3 className="font-medium">News Sources</h3>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {availableSources.map((source) => (
                <div key={source.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                  <Checkbox
                    id={`pref-source-${source.id}`}
                    checked={localPreferences.sources.includes(source.id)}
                    onCheckedChange={() => handleSourceToggle(source.id)}
                    data-testid={`checkbox-pref-source-${source.id}`}
                  />
                  <div className="flex-1">
                    <Label 
                      htmlFor={`pref-source-${source.id}`}
                      className="font-medium cursor-pointer"
                    >
                      {source.name}
                    </Label>
                    {source.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {source.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <Button 
            variant="outline" 
            onClick={onClose}
            data-testid="button-preferences-cancel"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isSaving || !localPreferences.location.trim() || 
                     localPreferences.interests.length === 0 || 
                     localPreferences.sources.length === 0}
            data-testid="button-preferences-save"
          >
            {isSaving ? (
              "Saving..."
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
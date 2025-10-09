import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command"
import { MapPin, Heart, Rss, Save, Moon, Sun, Monitor, X, Check, Languages, Bell } from "lucide-react"
import { useTheme } from "@/components/ThemeProvider"
import { zipCodeToCityState, formatLocation } from "@/lib/zipCodeUtils"
import { useIsMobile } from "@/hooks/use-mobile"

interface UserPreferences {
  language?: string
  location: string
  interests: string[]
  sources: string[]
  emailNotifications?: boolean
  pushNotifications?: boolean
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
  const [sourceInput, setSourceInput] = useState("")
  const [selectedSources, setSelectedSources] = useState<string[]>(preferences.sources)
  const [isSourcesOpen, setIsSourcesOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const isMobile = useIsMobile()

  const handleInterestToggle = (interest: string) => {
    setLocalPreferences(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }))
  }

  const handleSelectSource = (sourceId: string) => {
    if (!selectedSources.includes(sourceId)) {
      const newSources = [...selectedSources, sourceId]
      setSelectedSources(newSources)
      setLocalPreferences(prev => ({
        ...prev,
        sources: newSources
      }))
    }
    setIsSourcesOpen(false)
    setSourceInput("")
  }

  const handleRemoveSource = (sourceId: string) => {
    const newSources = selectedSources.filter(s => s !== sourceId)
    setSelectedSources(newSources)
    setLocalPreferences(prev => ({
      ...prev,
      sources: newSources
    }))
  }

  const filteredSources = availableSources.filter(source => 
    source.name.toLowerCase().includes(sourceInput.toLowerCase()) &&
    !selectedSources.includes(source.id)
  )

  const handleLocationChange = async (value: string) => {
    setLocalPreferences(prev => ({ ...prev, location: value }))
    
    // Check if it's a 5-digit zip code
    const zipCodeRegex = /^\d{5}$/
    if (zipCodeRegex.test(value.trim())) {
      const result = await zipCodeToCityState(value.trim())
      if (result) {
        const formattedLocation = formatLocation(result.city, result.state)
        setLocalPreferences(prev => ({ ...prev, location: formattedLocation }))
      }
    }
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
                onChange={(e) => handleLocationChange(e.target.value)}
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

          {/* Theme Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Monitor className="h-5 w-5 text-primary" />
              <h3 className="font-medium">Theme</h3>
            </div>
            <RadioGroup 
              value={theme} 
              onValueChange={setTheme}
              className="flex gap-6"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="light" id="theme-light" data-testid="radio-theme-light" />
                <Label htmlFor="theme-light" className="flex items-center gap-2 cursor-pointer">
                  <Sun className="h-4 w-4" />
                  Light
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="dark" id="theme-dark" data-testid="radio-theme-dark" />
                <Label htmlFor="theme-dark" className="flex items-center gap-2 cursor-pointer">
                  <Moon className="h-4 w-4" />
                  Dark
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="system" id="theme-system" data-testid="radio-theme-system" />
                <Label htmlFor="theme-system" className="flex items-center gap-2 cursor-pointer">
                  <Monitor className="h-4 w-4" />
                  System
                </Label>
              </div>
            </RadioGroup>
          </div>

          <Separator />

          {/* Language Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Languages className="h-5 w-5 text-primary" />
              <h3 className="font-medium">Language</h3>
            </div>
            <RadioGroup 
              value={localPreferences.language || 'en'} 
              onValueChange={(value) => setLocalPreferences(prev => ({ ...prev, language: value }))}
              className="flex gap-6"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="en" id="lang-en" data-testid="radio-lang-en" />
                <Label htmlFor="lang-en" className="cursor-pointer">
                  English
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="es" id="lang-es" data-testid="radio-lang-es" />
                <Label htmlFor="lang-es" className="cursor-pointer">
                  Español
                </Label>
              </div>
            </RadioGroup>
          </div>

          <Separator />

          {/* Notifications Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-primary" />
              <h3 className="font-medium">Notifications</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-notif" className="text-sm font-medium">
                    Email Notifications
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Receive updates about followed issues and bills
                  </p>
                </div>
                <Switch
                  id="email-notif"
                  checked={localPreferences.emailNotifications || false}
                  onCheckedChange={(checked) => setLocalPreferences(prev => ({ ...prev, emailNotifications: checked }))}
                  data-testid="switch-email-notifications"
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="push-notif" className="text-sm font-medium">
                    Push Notifications
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Get browser notifications for important updates
                  </p>
                </div>
                <Switch
                  id="push-notif"
                  checked={localPreferences.pushNotifications || false}
                  onCheckedChange={(checked) => setLocalPreferences(prev => ({ ...prev, pushNotifications: checked }))}
                  data-testid="switch-push-notifications"
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Sources Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Rss className="h-5 w-5 text-primary" />
              <h3 className="font-medium">Sources</h3>
            </div>
            <div className="space-y-3">
              {isMobile ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setIsSourcesOpen(true)}
                    className="justify-start w-full"
                    data-testid="button-source-selector"
                  >
                    <Rss className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                    Add sources...
                  </Button>
                  <Drawer open={isSourcesOpen} onOpenChange={setIsSourcesOpen}>
                    <DrawerContent>
                      <DrawerHeader>
                        <DrawerTitle>Select Sources</DrawerTitle>
                        <DrawerClose />
                      </DrawerHeader>
                      <div className="p-4">
                        <Command>
                          <CommandInput 
                            placeholder="Search sources..." 
                            value={sourceInput}
                            onValueChange={setSourceInput}
                            data-testid="input-source-search"
                          />
                          <CommandEmpty>No sources found.</CommandEmpty>
                          <CommandList>
                            <CommandGroup>
                              {filteredSources.map((source) => (
                                <CommandItem
                                  key={source.id}
                                  value={source.id}
                                  onSelect={(value) => {
                                    handleSelectSource(value)
                                    setIsSourcesOpen(false)
                                  }}
                                  data-testid={`item-source-${source.id}`}
                                >
                                  <Check
                                    className={`mr-2 h-4 w-4 ${
                                      selectedSources.includes(source.id) ? "opacity-100" : "opacity-0"
                                    }`}
                                  />
                                  <div className="flex-1">
                                    <div className="font-medium">{source.name}</div>
                                    {source.description && (
                                      <div className="text-sm text-muted-foreground">{source.description}</div>
                                    )}
                                  </div>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </div>
                    </DrawerContent>
                  </Drawer>
                </>
              ) : (
                <Popover open={isSourcesOpen} onOpenChange={setIsSourcesOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={isSourcesOpen}
                      className="justify-start w-full"
                      data-testid="button-source-selector"
                    >
                      <Rss className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                      Add sources...
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] p-0" align="start">
                    <Command>
                      <CommandInput 
                        placeholder="Search sources..." 
                        value={sourceInput}
                        onValueChange={setSourceInput}
                        data-testid="input-source-search"
                      />
                      <CommandEmpty>No sources found.</CommandEmpty>
                      <CommandList>
                        <CommandGroup>
                          {filteredSources.map((source) => (
                            <CommandItem
                              key={source.id}
                              value={source.id}
                              onSelect={handleSelectSource}
                              data-testid={`item-source-${source.id}`}
                            >
                              <Check
                                className={`mr-2 h-4 w-4 ${
                                  selectedSources.includes(source.id) ? "opacity-100" : "opacity-0"
                                }`}
                              />
                              <div className="flex-1">
                                <div className="font-medium">{source.name}</div>
                                {source.description && (
                                  <div className="text-sm text-muted-foreground">{source.description}</div>
                                )}
                              </div>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              )}
              
              <div className="flex flex-wrap gap-2 min-h-[2rem]">
                {selectedSources.map((sourceId) => {
                  const source = availableSources.find(s => s.id === sourceId)
                  return source ? (
                    <Badge 
                      key={sourceId}
                      variant="secondary"
                      className="flex items-center gap-1"
                      data-testid={`badge-source-${sourceId}`}
                    >
                      {source.name}
                      <X 
                        className="h-3 w-3 cursor-pointer hover:text-destructive"
                        onClick={() => handleRemoveSource(sourceId)}
                        data-testid={`button-remove-source-${sourceId}`}
                      />
                    </Badge>
                  ) : null
                })}
              </div>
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
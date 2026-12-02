import { useEffect, useState } from "react"
import { useInterfaceCopy, useInterfaceLanguage, translateHomeTopic } from "@/lib/interface-language"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from "@/components/ui/drawer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { CustomSourcesEditor } from "@/components/CustomSourcesEditor"
import { feedOrderChoices, feedOrderIds, type FeedOrder } from "@shared/feed-order"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandInput, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command"
import { MapPin, Heart, Rss, Save, Moon, Sun, Monitor, X, Check, Languages, Bell, Sparkles, MessageSquareText } from "lucide-react"
import { useTheme } from "@/components/ThemeProvider"
import { resolveLocationInput } from "@/lib/zipCodeUtils"
import { useIsMobile } from "@/hooks/use-mobile"
import { ReduceMotionControl } from "@/components/motion/ReduceMotionControl"
import { isMachineTranslatedLanguage, readingLanguages } from "@shared/languages"
import type { AiAssistant } from "@shared/ai-assistants"

interface UserPreferences {
  language?: string
  location: string
  interests: string[]
  sources: string[]
  emailNotifications?: boolean
  pushNotifications?: boolean
  aiAssistant?: AiAssistant
  aboutMe?: string
  feedOrder?: FeedOrder
}

interface PreferencesModalProps {
  isOpen: boolean
  onClose: () => void
  preferences: UserPreferences
  availableSources?: Array<{ id: string; name: string; description?: string }>
  onSave?: (preferences: UserPreferences) => void
  /** Signed-in reader, for adding their own sources. */
  userId?: string
  onCustomSourcesChange?: () => void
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
  onSave,
  userId,
  onCustomSourcesChange,
}: PreferencesModalProps) {
  const ui = useInterfaceCopy()
  const language = useInterfaceLanguage()
  const [localPreferences, setLocalPreferences] = useState<UserPreferences>(preferences)
  const [isSaving, setIsSaving] = useState(false)
  const [sourceInput, setSourceInput] = useState("")
  const [selectedSources, setSelectedSources] = useState<string[]>(preferences.sources)
  const [isSourcesOpen, setIsSourcesOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const isMobile = useIsMobile()

  useEffect(() => {
    if (!isOpen) return
    setLocalPreferences(preferences)
    setSelectedSources(preferences.sources)
    setSourceInput("")
    setIsSourcesOpen(false)
  }, [isOpen])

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
    
    // A 5-digit ZIP (states and territories) becomes "City, State".
    if (/^\d{5}$/.test(value.trim())) {
      const resolved = await resolveLocationInput(value)
      setLocalPreferences(prev => ({ ...prev, location: resolved }))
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
          <DialogTitle>{ui("Settings", "Configuración")}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Location Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-primary" />
              <h3 className="font-medium">{ui("Location", "Ubicación")}</h3>
            </div>
            <div className="space-y-2">
              <Label htmlFor="location-pref">City, State or ZIP Code</Label>
              <Input
                id="location-pref"
                placeholder={ui("e.g., San Francisco, CA or 94102", "p. ej., San Francisco, CA o 94102")}
                value={localPreferences.location}
                onChange={(e) => handleLocationChange(e.target.value)}
                data-testid="input-location-pref"
              />
            </div>
          </div>

          <Separator />

          {/* Feed order: the reader decides whether For You is tailored at all. */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Rss className="h-5 w-5 text-primary" aria-hidden="true" />
              <h3 id="feed-order-pref" className="font-medium">{ui("Feed order", "Orden del feed")}</h3>
            </div>
            <RadioGroup
              aria-labelledby="feed-order-pref"
              value={localPreferences.feedOrder || "tailored"}
              onValueChange={(value) => setLocalPreferences(prev => ({ ...prev, feedOrder: value as FeedOrder }))}
              className="grid gap-2"
            >
              {feedOrderIds.map(id => (
                <div key={id} className="flex items-start gap-3">
                  <RadioGroupItem value={id} id={`feed-order-pref-${id}`} className="mt-0.5" data-testid={`radio-feed-order-pref-${id}`} />
                  <Label htmlFor={`feed-order-pref-${id}`} className="cursor-pointer font-normal">
                    <span className="block font-medium">{ui(feedOrderChoices[id].en, feedOrderChoices[id].es)}</span>
                    <span className="block text-xs text-muted-foreground">{ui(feedOrderChoices[id].enHint, feedOrderChoices[id].esHint)}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <Separator />

          {/* In the reader's own words: tunes the feed and the AI buttons. */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <MessageSquareText className="h-5 w-5 text-primary" aria-hidden="true" />
              <h3 className="font-medium">{ui("Anything else we should know?", "¿Algo más que debamos saber?")}</h3>
            </div>
            <div className="space-y-2">
              <Label htmlFor="about-me" className="text-sm font-normal text-muted-foreground">
                {ui("In your own words: what matters to you, where you go, what you want to hear about.",
                    "En tus palabras: qué te importa, por dónde te mueves, de qué quieres enterarte.")}
              </Label>
              <Textarea
                id="about-me"
                rows={3}
                maxLength={500}
                aria-describedby="about-me-help"
                placeholder={ui("e.g., I rent, take the bus to DC, and follow school board meetings.",
                                "p. ej., alquilo, voy en guagua al trabajo y sigo las reuniones de la junta escolar.")}
                value={localPreferences.aboutMe ?? ""}
                onChange={(e) => setLocalPreferences(prev => ({ ...prev, aboutMe: e.target.value }))}
                data-testid="input-about-me"
              />
              <p id="about-me-help" className="flex justify-between gap-3 text-xs text-muted-foreground">
                <span>{ui("Used to order your feed and added to the AI buttons' questions. Leave out private details like health or finances.",
                          "Se usa para ordenar tu feed y se añade a las preguntas de los botones de IA. No incluyas datos privados como salud o finanzas.")}</span>
                <span className="shrink-0 tabular-nums">{(localPreferences.aboutMe ?? "").length}/500</span>
              </p>
            </div>
          </div>

          <Separator />

          {/* Interests Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Heart className="h-5 w-5 text-primary" />
              <h3 className="font-medium">{ui("Topics of interest", "Temas de interés")}</h3>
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
                    {language === "es" ? (interest === "Community Development" ? "Desarrollo comunitario" : translateHomeTopic(interest, language)) : interest}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Site settings: appearance, language and motion live together */}
          <section className="space-y-5" aria-labelledby="site-settings-heading">
            <h3 id="site-settings-heading" className="text-sm font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              {ui("Site settings", "Ajustes del sitio")}
            </h3>
          {/* Theme Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Monitor className="h-5 w-5 text-primary" />
              <h4 className="font-medium">{ui("Theme", "Tema visual")}</h4>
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
                  {ui("Light", "Claro")}
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="dark" id="theme-dark" data-testid="radio-theme-dark" />
                <Label htmlFor="theme-dark" className="flex items-center gap-2 cursor-pointer">
                  <Moon className="h-4 w-4" />
                  {ui("Dark", "Oscuro")}
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="system" id="theme-system" data-testid="radio-theme-system" />
                <Label htmlFor="theme-system" className="flex items-center gap-2 cursor-pointer">
                  <Monitor className="h-4 w-4" />
                  {ui("System", "Sistema")}
                </Label>
              </div>
            </RadioGroup>
          </div>
          {/* Language Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Languages className="h-5 w-5 text-primary" />
              <h4 className="font-medium">{ui("Language", "Idioma")}</h4>
            </div>
            <RadioGroup 
              value={localPreferences.language || 'en'} 
              onValueChange={(value) => setLocalPreferences(prev => ({ ...prev, language: value }))}
              className="flex flex-wrap gap-x-6 gap-y-3"
            >
              {readingLanguages.map(option => (
                <div key={option.code} className="flex items-center space-x-2">
                  <RadioGroupItem value={option.code} id={`lang-${option.code}`} data-testid={`radio-lang-${option.code}`} />
                  <Label htmlFor={`lang-${option.code}`} className="cursor-pointer" lang={option.code}>
                    {option.code === "en" ? ui("English", "Inglés") : option.nativeName}
                  </Label>
                </div>
              ))}
            </RadioGroup>
            {isMachineTranslatedLanguage(localPreferences.language) && (
              <p className="text-xs text-muted-foreground" data-testid="text-machine-translation-note">
                {ui(
                  "Pages, stories and AI answers are machine-translated and may contain errors.",
                  "Las páginas, noticias y respuestas de IA se traducen automáticamente y pueden contener errores."
                )}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-primary" />
              <h4 id="ai-preference-heading" className="font-medium">{ui("AI buttons", "Botones de IA")}</h4>
            </div>
            <p className="text-xs text-muted-foreground">
              {ui("\"How does this impact me?\", fact-checks and drafts can use Citizai's AI or open your own assistant.",
                "«¿Cómo me afecta?», las verificaciones y los borradores pueden usar la IA de Citizai o abrir tu propio asistente.")}
            </p>
            <RadioGroup
              aria-labelledby="ai-preference-heading"
              value={localPreferences.aiAssistant || "citizai"}
              onValueChange={(value) => setLocalPreferences(prev => ({ ...prev, aiAssistant: value as AiAssistant }))}
              className="flex flex-wrap gap-x-6 gap-y-3"
            >
              {([["citizai", ui("Citizai's AI", "IA de Citizai")], ["chatgpt", "ChatGPT"], ["claude", "Claude"], ["perplexity", "Perplexity"]] as const).map(([id, label]) => (
                <div key={id} className="flex items-center space-x-2">
                  <RadioGroupItem value={id} id={`ai-pref-${id}`} data-testid={`radio-ai-pref-${id}`} />
                  <Label htmlFor={`ai-pref-${id}`} className="cursor-pointer">{label}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <h4 id="motion-preference-heading" className="text-sm font-medium">{ui("Motion", "Movimiento")}</h4>
            <ReduceMotionControl />
          </div>
          </section>

          <Separator />

          {/* Notifications Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-primary" />
              <h3 className="font-medium">{ui("Notifications", "Notificaciones")}</h3>
            </div>
            {/* Nothing sends these yet; the switches stay off until it does. */}
            <p id="notifications-soon" className="text-xs text-muted-foreground">
              {ui("Citizai doesn't send notifications yet. For now, add civic dates to your calendar from the Calendar page.",
                  "Citizai todavía no envía notificaciones. Por ahora, añade fechas cívicas a tu calendario desde la página Calendario.")}
            </p>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-notif" className="flex items-center gap-2 text-sm font-medium">
                    {ui("Email Notifications", "Notificaciones por correo")}
                    <Badge variant="secondary" className="text-[10px] font-medium">{ui("Coming soon", "Próximamente")}</Badge>
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {ui("Receive updates about followed issues and bills", "Recibe novedades sobre los temas y proyectos de ley que sigues")}
                  </p>
                </div>
                <Switch
                  id="email-notif"
                  checked={false}
                  disabled
                  aria-describedby="notifications-soon"
                  data-testid="switch-email-notifications"
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="push-notif" className="flex items-center gap-2 text-sm font-medium">
                    {ui("Push Notifications", "Notificaciones del navegador")}
                    <Badge variant="secondary" className="text-[10px] font-medium">{ui("Coming soon", "Próximamente")}</Badge>
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {ui("Get browser notifications for important updates", "Recibe avisos importantes en tu navegador")}
                  </p>
                </div>
                <Switch
                  id="push-notif"
                  checked={false}
                  disabled
                  aria-describedby="notifications-soon"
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
              <h3 className="font-medium">{ui("Sources", "Fuentes")}</h3>
            </div>
            <div className="space-y-3">
              <Popover open={isSourcesOpen} onOpenChange={setIsSourcesOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={isSourcesOpen}
                    className="justify-start w-full md:w-auto"
                    data-testid="button-source-selector"
                  >
                    <Rss className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                    {ui("Add sources...", "Añadir fuentes...")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="z-[310] w-[400px] max-w-[calc(100vw-2rem)] p-0" align="start" sideOffset={4}>
                  <Command>
                    <CommandInput 
                      placeholder={ui("Search sources...", "Buscar fuentes...")}
                      value={sourceInput}
                      onValueChange={setSourceInput}
                      data-testid="input-source-search"
                    />
                    <CommandList>
                      <CommandEmpty>{ui("No sources found.", "No se encontraron fuentes.")}</CommandEmpty>
                      <CommandGroup>
                        {filteredSources.map((source) => (
                          <CommandItem
                            key={source.id}
                            value={`${source.name} ${source.description ?? ""} ${source.id}`}
                            onSelect={() => handleSelectSource(source.id)}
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
              {userId && <CustomSourcesEditor userId={userId} onChange={onCustomSourcesChange} />}
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <Button 
            variant="outline" 
            onClick={onClose}
            data-testid="button-preferences-cancel"
          >
            {ui("Cancel", "Cancelar")}
          </Button>
          <Button 
            onClick={handleSave}
            disabled={isSaving || !localPreferences.location.trim() ||
                     localPreferences.interests.length === 0}
            data-testid="button-preferences-save"
          >
            {isSaving ? (
              ui("Saving...", "Guardando...")
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {ui("Save Changes", "Guardar cambios")}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { MapPin, Heart, Rss, ArrowRight, ArrowLeft, Globe, Sparkles } from "lucide-react"
import { isMachineTranslatedLanguage, readingLanguages } from "@shared/languages"
import { readReadingLanguage } from "@/components/auth/auth-language"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { resolveLocationInput } from "@/lib/zipCodeUtils"
import type { AiAssistant } from "@shared/ai-assistants"
import { feedOrderChoices, feedOrderIds, type FeedOrder } from "@shared/feed-order"
import { groupSourcesForPlace } from "@shared/source-groups"

interface OnboardingData {
  language: string
  location: string
  interests: string[]
  sources: string[]
  aiAssistant: AiAssistant
  feedOrder: FeedOrder
}

interface OnboardingFlowProps {
  availableSources?: Array<{ id: string; name: string; description?: string; jurisdiction?: string }>
  onComplete?: (data: OnboardingData) => void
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

export const AI_CHOICES: Array<{ id: AiAssistant; title: string; description: string }> = [
  { id: "citizai", title: "Citizai's AI", description: "Answers appear right here. Free, and no other account needed." },
  { id: "chatgpt", title: "My ChatGPT", description: "Opens ChatGPT in a new tab with the question, your place and a request for official sources." },
  { id: "claude", title: "My Claude", description: "Opens Claude in a new tab with the question, your place and a request for official sources." },
  { id: "perplexity", title: "My Perplexity", description: "Opens Perplexity in a new tab with the question, your place and a request for official sources." },
  { id: "none", title: "No AI", description: "Hides AI buttons. Everything else works the same." },
]

export default function OnboardingFlow({ availableSources = [], onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(0)
  const [data, setData] = useState<OnboardingData>({
    language: readingLanguages.some(option => option.code === readReadingLanguage()) ? readReadingLanguage() : "en",
    location: "",
    interests: [],
    sources: [],
    aiAssistant: "citizai",
    feedOrder: "tailored",
  })

  const [showElsewhere, setShowElsewhere] = useState(false)
  // Pasquines first, then newsrooms from the reader's place, then national, then the rest.
  const sourceGroups = groupSourcesForPlace(availableSources, data.location)
  const elsewhereCount = sourceGroups.elsewhere.reduce((sum, group) => sum + group.sources.length, 0)
  const elsewhereChosen = sourceGroups.elsewhere.reduce((sum, group) => sum + group.sources.filter(source => data.sources.includes(source.id)).length, 0)

  const STEPS = 5
  const progress = ((step + 1) / STEPS) * 100

  const handleLanguageSubmit = () => {
    setStep(1)
  }

  const handleLocationSubmit = async () => {
    if (!data.location.trim()) return
    // Save "San Juan, Puerto Rico", not a bare ZIP the rest of the app can't place.
    const location = await resolveLocationInput(data.location)
    setData(prev => ({ ...prev, location }))
    setStep(2)
  }

  const handleInterestToggle = (interest: string) => {
    setData(prev => ({
      ...prev,
      interests: prev.interests.includes(interest)
        ? prev.interests.filter(i => i !== interest)
        : [...prev.interests, interest]
    }))
  }

  const handleSourceToggle = (sourceId: string) => {
    setData(prev => ({
      ...prev,
      sources: prev.sources.includes(sourceId)
        ? prev.sources.filter(s => s !== sourceId)
        : [...prev.sources, sourceId]
    }))
  }

  const handleComplete = () => {
    onComplete?.(data)
  }

  const renderSource = (source: { id: string; name: string; description?: string }) => (
    <div key={source.id} className="flex items-start space-x-3 p-3 border rounded-lg">
      <Checkbox
        id={`source-${source.id}`}
        checked={data.sources.includes(source.id)}
        onCheckedChange={() => handleSourceToggle(source.id)}
        data-testid={`checkbox-source-${source.id}`}
      />
      <div className="flex-1">
        <Label 
          htmlFor={`source-${source.id}`}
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
  )

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center justify-between mb-4">
            <div>
              <CardTitle className="text-2xl font-semibold">Welcome to Citizai</CardTitle>
              <CardDescription>
                Let's personalize your civic information experience
              </CardDescription>
            </div>
            <div className="text-sm text-muted-foreground">
              Step {step + 1} of {STEPS}
            </div>
          </div>
          <Progress value={progress} className="w-full" data-testid="progress-onboarding" />
        </CardHeader>

        <CardContent>
          {step === 0 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-6">
                <Globe className="h-6 w-6 text-primary" />
                <h3 className="text-lg font-medium">Choose your language</h3>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {readingLanguages.map(option => (
                  <Button
                    key={option.code}
                    variant={data.language === option.code ? "default" : "outline"}
                    onClick={() => setData(prev => ({ ...prev, language: option.code }))}
                    className="h-24 text-lg"
                    lang={option.code}
                    data-testid={`button-language-${option.code}`}
                  >
                    {option.nativeName}
                  </Button>
                ))}
              </div>
              {isMachineTranslatedLanguage(data.language) && (
                <p className="text-sm text-muted-foreground">
                  Pages, stories and AI answers are machine-translated and may contain errors.
                </p>
              )}
              
              <div className="flex justify-end">
                <Button 
                  onClick={handleLanguageSubmit}
                  data-testid="button-language-next"
                >
                  Next <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-6">
                <MapPin className="h-6 w-6 text-primary" />
                <h3 className="text-lg font-medium">What's your location?</h3>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="location">City, State or ZIP Code</Label>
                <Input
                  id="location"
                  placeholder="e.g., San Francisco, CA or 94102"
                  value={data.location}
                  onChange={(e) => setData(prev => ({ ...prev, location: e.target.value }))}
                  data-testid="input-location"
                />
              </div>
              
              <div className="flex justify-between">
                <Button 
                  variant="outline" 
                  onClick={() => setStep(0)}
                  data-testid="button-location-back"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button 
                  onClick={handleLocationSubmit}
                  disabled={!data.location.trim()}
                  data-testid="button-location-next"
                >
                  Next <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-6">
                <Heart className="h-6 w-6 text-primary" />
                <h3 className="text-lg font-medium">What topics interest you?</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                {INTEREST_OPTIONS.map((interest) => (
                  <div key={interest} className="flex items-center space-x-2">
                    <Checkbox
                      id={`interest-${interest}`}
                      checked={data.interests.includes(interest)}
                      onCheckedChange={() => handleInterestToggle(interest)}
                      data-testid={`checkbox-interest-${interest.toLowerCase()}`}
                    />
                    <Label 
                      htmlFor={`interest-${interest}`}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {interest}
                    </Label>
                  </div>
                ))}
              </div>
              
              <div className="flex justify-between">
                <Button 
                  variant="outline" 
                  onClick={() => setStep(1)}
                  data-testid="button-interests-back"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button 
                  onClick={() => setStep(3)}
                  disabled={data.interests.length === 0}
                  data-testid="button-interests-next"
                >
                  Next <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 mb-6">
                <Rss className="h-6 w-6 text-primary" />
                <h3 className="text-lg font-medium">Choose your sources</h3>
              </div>
              
              {availableSources.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading available sources...
                </div>
              ) : (
                <div className="max-h-[26rem] space-y-5 overflow-y-auto pr-1">
                  {sourceGroups.pinned.length > 0 && (
                    <div className="space-y-3">{sourceGroups.pinned.map(renderSource)}</div>
                  )}
                  {sourceGroups.local.length > 0 && (
                    <section aria-labelledby="sources-local" className="space-y-3">
                      <h4 id="sources-local" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">From {sourceGroups.place}</h4>
                      {sourceGroups.local.map(renderSource)}
                    </section>
                  )}
                  {sourceGroups.national.length > 0 && (
                    <section aria-labelledby="sources-national" className="space-y-3">
                      <h4 id="sources-national" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">National</h4>
                      {sourceGroups.national.map(renderSource)}
                    </section>
                  )}
                  {elsewhereCount > 0 && (
                    <div className="space-y-4">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-expanded={showElsewhere}
                        aria-controls="sources-elsewhere"
                        onClick={() => setShowElsewhere(open => !open)}
                        data-testid="button-sources-elsewhere"
                      >
                        {showElsewhere ? "Hide sources from other places" : `Show sources from other places (${elsewhereCount})`}
                        {elsewhereChosen > 0 && ` · ${elsewhereChosen} chosen`}
                      </Button>
                      {showElsewhere && (
                        <div id="sources-elsewhere" className="space-y-5">
                          {sourceGroups.elsewhere.map(group => (
                            <section key={group.place} aria-label={`From ${group.place}`} className="space-y-3">
                              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground" aria-hidden="true">From {group.place}</h4>
                              {group.sources.map(renderSource)}
                            </section>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              
              <div className="space-y-3 border-t pt-5">
                <h4 id="feed-order-heading" className="font-medium">How should your feed be ordered?</h4>
                <RadioGroup
                  aria-labelledby="feed-order-heading"
                  value={data.feedOrder}
                  onValueChange={(value) => setData(prev => ({ ...prev, feedOrder: value as FeedOrder }))}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  {feedOrderIds.map(id => (
                    <Label
                      key={id}
                      htmlFor={`feed-order-${id}`}
                      className="flex cursor-pointer items-start gap-3 rounded-md border p-3 font-normal has-[[data-state=checked]]:border-[#0A3161] has-[[data-state=checked]]:bg-[#0A3161]/5 dark:has-[[data-state=checked]]:border-[#8fb0e0] dark:has-[[data-state=checked]]:bg-[#8fb0e0]/10"
                    >
                      <RadioGroupItem value={id} id={`feed-order-${id}`} className="mt-0.5" data-testid={`radio-feed-order-${id}`} />
                      <span>
                        <span className="block font-medium">{feedOrderChoices[id].en}</span>
                        <span className="block text-sm text-muted-foreground">{feedOrderChoices[id].enHint}</span>
                      </span>
                    </Label>
                  ))}
                </RadioGroup>
                <p className="text-xs text-muted-foreground">You can change this anytime in Settings or above your feed.</p>
              </div>

              <div className="flex justify-between">
                <Button 
                  variant="outline" 
                  onClick={() => setStep(2)}
                  data-testid="button-sources-back"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button 
                  onClick={() => setStep(4)}
                  disabled={data.sources.length === 0}
                  data-testid="button-sources-next"
                >
                  Next <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <Sparkles className="h-6 w-6 text-primary" />
                <h3 id="ai-choice-heading" className="text-lg font-medium">Which AI should Citizai use?</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Buttons like "How does this impact me?" and letter drafts can use Citizai's AI, open your own assistant with the question filled in, or be turned off. You can change this later in Settings.
              </p>
              <RadioGroup
                aria-labelledby="ai-choice-heading"
                value={data.aiAssistant}
                onValueChange={(value) => setData(prev => ({ ...prev, aiAssistant: value as AiAssistant }))}
                className="grid gap-3"
              >
                {AI_CHOICES.map(choice => (
                  <Label
                    key={choice.id}
                    htmlFor={`ai-${choice.id}`}
                    className="flex cursor-pointer items-start gap-3 rounded-md border p-3 font-normal has-[[data-state=checked]]:border-[#0A3161] has-[[data-state=checked]]:bg-[#0A3161]/5 dark:has-[[data-state=checked]]:border-[#8fb0e0] dark:has-[[data-state=checked]]:bg-[#8fb0e0]/10"
                  >
                    <RadioGroupItem value={choice.id} id={`ai-${choice.id}`} className="mt-0.5" data-testid={`radio-ai-${choice.id}`} />
                    <span>
                      <span className="block font-medium">{choice.title}</span>
                      <span className="block text-sm text-muted-foreground">{choice.description}</span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(3)} data-testid="button-ai-back">
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button onClick={handleComplete} data-testid="button-complete-onboarding">
                  Complete Setup
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
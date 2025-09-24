import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { MapPin, Heart, Rss, ArrowRight, ArrowLeft } from "lucide-react"

interface OnboardingData {
  location: string
  interests: string[]
  sources: string[]
}

interface OnboardingFlowProps {
  availableSources?: Array<{ id: string; name: string; description?: string }>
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

export default function OnboardingFlow({ availableSources = [], onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(1)
  const [data, setData] = useState<OnboardingData>({
    location: "",
    interests: [],
    sources: []
  })

  const progress = (step / 3) * 100

  const handleLocationSubmit = () => {
    if (data.location.trim()) {
      setStep(2)
    }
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
              Step {step} of 3
            </div>
          </div>
          <Progress value={progress} className="w-full" data-testid="progress-onboarding" />
        </CardHeader>

        <CardContent>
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
              
              <div className="flex justify-end">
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
                <h3 className="text-lg font-medium">Choose your news sources</h3>
              </div>
              
              {availableSources.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading available sources...
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {availableSources.map((source) => (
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
                  ))}
                </div>
              )}
              
              <div className="flex justify-between">
                <Button 
                  variant="outline" 
                  onClick={() => setStep(2)}
                  data-testid="button-sources-back"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back
                </Button>
                <Button 
                  onClick={handleComplete}
                  disabled={data.sources.length === 0}
                  data-testid="button-complete-onboarding"
                >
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
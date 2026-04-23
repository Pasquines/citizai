import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MessageSquarePlus, Save, Lightbulb, Target } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { queryClient } from "@/lib/queryClient"

type Stance = 'strongly-support' | 'support' | 'neutral' | 'oppose' | 'strongly-oppose'
type Priority = 'high' | 'medium' | 'low'

interface TakePositionModalProps {
  isOpen: boolean
  onClose: () => void
  userId?: string
}

const stanceOptions = [
  { value: 'strongly-support', label: 'Strongly support', color: 'bg-green-600' },
  { value: 'support', label: 'Support', color: 'bg-green-400' },
  { value: 'neutral', label: 'Neutral', color: 'bg-gray-400' },
  { value: 'oppose', label: 'Oppose', color: 'bg-red-400' },
  { value: 'strongly-oppose', label: 'Strongly oppose', color: 'bg-red-600' },
]

const priorityOptions = [
  { value: 'high', label: 'High priority', color: 'bg-red-500' },
  { value: 'medium', label: 'Medium priority', color: 'bg-yellow-500' },
  { value: 'low', label: 'Low priority', color: 'bg-green-500' },
]

export default function TakePositionModal({ isOpen, onClose, userId }: TakePositionModalProps) {
  const { toast } = useToast()
  const [issue, setIssue] = useState("")
  const [stance, setStance] = useState<Stance>('neutral')
  const [reasoning, setReasoning] = useState("")
  const [priority, setPriority] = useState<Priority>('medium')
  const [isSaving, setIsSaving] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    if (!issue.trim()) return
    if (!userId) {
      toast({ title: "Not signed in", description: "Please sign in to save a position.", variant: "destructive" })
      return
    }

    setIsSaving(true)

    try {
      // Save position to database
      const saveRes = await fetch(`/api/user/${userId}/positions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issue: issue.trim(),
          stance,
          priority,
          reasoning: reasoning.trim() || undefined,
        }),
      })

      if (!saveRes.ok) {
        throw new Error('Failed to save position')
      }

      // Invalidate positions cache so My Actions updates
      queryClient.invalidateQueries({ queryKey: ['/api/user', userId, 'positions'] })

      setSaved(true)
      toast({ title: "Position saved", description: "Your stance has been recorded in My Actions." })

      // Also fetch AI suggestions in the background
      try {
        const suggestRes = await fetch('/api/civic/position-suggestions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ issue: issue.trim(), stance, reasoning: reasoning.trim() || undefined }),
        })
        if (suggestRes.ok) {
          const data = await suggestRes.json()
          setSuggestions(data.suggestions || [])
        }
      } catch {
        // suggestions are non-critical
      }
    } catch (error) {
      console.error('Failed to save position:', error)
      toast({ title: "Could not save", description: "Something went wrong. Please try again.", variant: "destructive" })
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    setIssue("")
    setStance('neutral')
    setReasoning("")
    setPriority('medium')
    setSuggestions([])
    setSaved(false)
  }

  const handleClose = () => {
    handleReset()
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="modal-take-position">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-primary" />
            Take a position on an issue
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-3">
            <Label htmlFor="issue">What issue would you like to take a position on?</Label>
            <Input
              id="issue"
              placeholder="e.g., Public transportation funding, Climate action plan, Housing policy..."
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              data-testid="input-issue"
              disabled={saved}
            />
          </div>

          <div className="space-y-3">
            <Label>Your stance on this issue:</Label>
            <RadioGroup
              value={stance}
              onValueChange={(value) => setStance(value as Stance)}
              className="space-y-2"
              disabled={saved}
            >
              {stanceOptions.map((option) => (
                <div key={option.value} className="flex items-center space-x-2">
                  <RadioGroupItem
                    value={option.value}
                    id={`stance-${option.value}`}
                    data-testid={`radio-stance-${option.value}`}
                  />
                  <Label
                    htmlFor={`stance-${option.value}`}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <div className={`w-3 h-3 rounded-full ${option.color}`} />
                    {option.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-3">
            <Label htmlFor="reasoning">Why do you feel this way? (Optional)</Label>
            <Textarea
              id="reasoning"
              placeholder="Share your thoughts, experiences, or reasons for this position..."
              value={reasoning}
              onChange={(e) => setReasoning(e.target.value)}
              rows={4}
              data-testid="textarea-reasoning"
              disabled={saved}
            />
          </div>

          <div className="space-y-3">
            <Label>How important is this issue to you?</Label>
            <RadioGroup
              value={priority}
              onValueChange={(value) => setPriority(value as Priority)}
              className="flex gap-4"
              disabled={saved}
            >
              {priorityOptions.map((option) => (
                <div key={option.value} className="flex items-center space-x-2">
                  <RadioGroupItem
                    value={option.value}
                    id={`priority-${option.value}`}
                    data-testid={`radio-priority-${option.value}`}
                  />
                  <Label
                    htmlFor={`priority-${option.value}`}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <div className={`w-3 h-3 rounded-full ${option.color}`} />
                    {option.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {suggestions.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lightbulb className="h-5 w-5 text-primary" />
                  Suggested actions based on your position
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {suggestions.map((suggestion, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm">
                      <Target className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <span data-testid={`suggestion-${index}`}>{suggestion}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex justify-between pt-4">
          <Button variant="outline" onClick={handleReset} disabled={isSaving}>
            Clear form
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleClose}>
              {saved ? "Close" : "Cancel"}
            </Button>
            {!saved && (
              <Button
                onClick={handleSave}
                disabled={!issue.trim() || isSaving}
                data-testid="button-save-position"
              >
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? "Saving..." : "Save position"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

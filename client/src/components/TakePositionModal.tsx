import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MessageSquarePlus, Save, Lightbulb, Target } from "lucide-react"

interface Position {
  issue: string
  stance: 'strongly-support' | 'support' | 'neutral' | 'oppose' | 'strongly-oppose'
  reasoning?: string
  priority: 'high' | 'medium' | 'low'
}

interface TakePositionModalProps {
  isOpen: boolean
  onClose: () => void
  onSavePosition?: (position: Position) => void
}

export default function TakePositionModal({ isOpen, onClose, onSavePosition }: TakePositionModalProps) {
  const [issue, setIssue] = useState("")
  const [stance, setStance] = useState<Position['stance']>('neutral')
  const [reasoning, setReasoning] = useState("")
  const [priority, setPriority] = useState<Position['priority']>('medium')
  const [isSaving, setIsSaving] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])

  const stanceOptions = [
    { value: 'strongly-support', label: 'Strongly Support', color: 'bg-green-600' },
    { value: 'support', label: 'Support', color: 'bg-green-400' },
    { value: 'neutral', label: 'Neutral', color: 'bg-gray-400' },
    { value: 'oppose', label: 'Oppose', color: 'bg-red-400' },
    { value: 'strongly-oppose', label: 'Strongly Oppose', color: 'bg-red-600' }
  ]

  const priorityOptions = [
    { value: 'high', label: 'High Priority', color: 'bg-red-500' },
    { value: 'medium', label: 'Medium Priority', color: 'bg-yellow-500' },
    { value: 'low', label: 'Low Priority', color: 'bg-green-500' }
  ]

  const handleSave = async () => {
    if (!issue.trim()) return

    setIsSaving(true)
    
    try {
      const response = await fetch('/api/civic/position-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issue: issue.trim(),
          stance,
          reasoning: reasoning.trim() || undefined
        })
      })

      if (response.ok) {
        const data = await response.json()
        setSuggestions(data.suggestions || [])
      } else {
        setSuggestions([
          "Contact your local representative about this issue",
          "Attend upcoming town hall or public meetings",
          "Join local advocacy groups focused on this topic"
        ])
      }
    } catch (error) {
      console.error('Failed to get suggestions:', error)
      setSuggestions([
        "Contact your local representative about this issue",
        "Attend upcoming town hall or public meetings"
      ])
    }
    
    const position: Position = {
      issue: issue.trim(),
      stance,
      reasoning: reasoning.trim() || undefined,
      priority
    }
    
    onSavePosition?.(position)
    setIsSaving(false)
  }

  const handleReset = () => {
    setIssue("")
    setStance('neutral')
    setReasoning("")
    setPriority('medium')
    setSuggestions([])
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto" data-testid="modal-take-position">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-primary" />
            Take a Position on an Issue
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Issue Input */}
          <div className="space-y-3">
            <Label htmlFor="issue">What issue would you like to take a position on?</Label>
            <Input
              id="issue"
              placeholder="e.g., Public Transportation Funding, Climate Action Plan, Housing Policy..."
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              data-testid="input-issue"
            />
          </div>

          {/* Stance Selection */}
          <div className="space-y-3">
            <Label>Your stance on this issue:</Label>
            <RadioGroup 
              value={stance} 
              onValueChange={(value) => setStance(value as Position['stance'])}
              className="space-y-2"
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

          {/* Reasoning */}
          <div className="space-y-3">
            <Label htmlFor="reasoning">Why do you feel this way? (Optional)</Label>
            <Textarea
              id="reasoning"
              placeholder="Share your thoughts, experiences, or reasons for this position..."
              value={reasoning}
              onChange={(e) => setReasoning(e.target.value)}
              rows={4}
              data-testid="textarea-reasoning"
            />
          </div>

          {/* Priority */}
          <div className="space-y-3">
            <Label>How important is this issue to you?</Label>
            <RadioGroup 
              value={priority} 
              onValueChange={(value) => setPriority(value as Position['priority'])}
              className="flex gap-4"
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

          {/* AI Suggestions */}
          {suggestions.length > 0 && (
            <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lightbulb className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  Suggested Actions Based on Your Position
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {suggestions.map((suggestion, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm">
                      <Target className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                      <span data-testid={`suggestion-${index}`}>{suggestion}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex justify-between pt-4">
          <Button variant="outline" onClick={handleReset}>
            Clear Form
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleSave}
              disabled={!issue.trim() || isSaving}
              data-testid="button-save-position"
            >
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? "Saving..." : "Save Position"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
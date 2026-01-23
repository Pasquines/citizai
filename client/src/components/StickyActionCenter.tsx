import { useState } from "react"
import { Button } from "@/components/ui/button"
import { 
  ChevronUp, 
  ChevronDown, 
  UserCheck, 
  Vote, 
  MessageSquarePlus, 
  AlertTriangle
} from "lucide-react"
import { cn } from "@/lib/utils"

interface StickyActionCenterProps {
  onFindOfficials: () => void
  onVoterStatus: () => void
  onTakePosition: () => void
  onReportIssue: () => void
}

export default function StickyActionCenter({
  onFindOfficials,
  onVoterStatus,
  onTakePosition,
  onReportIssue
}: StickyActionCenterProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div 
      className={cn(
        "fixed bottom-0 left-0 right-0 z-50 bg-card border-t shadow-lg transition-all duration-300"
      )}
      data-testid="sticky-action-center"
    >
      <div className="max-w-4xl mx-auto px-4">
        <div 
          className="flex items-center justify-between py-2 cursor-pointer"
          onClick={() => setIsExpanded(!isExpanded)}
          data-testid="action-center-toggle"
        >
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm font-medium uppercase tracking-wide">
              Quick Civic Actions
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded(!isExpanded)
            }}
            data-testid="button-expand-actions"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </Button>
        </div>

        {isExpanded && (
          <div 
            className="grid grid-cols-2 md:grid-cols-4 gap-2 pb-3"
            data-testid="action-center-buttons"
          >
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
              onClick={() => {
                onFindOfficials()
                setIsExpanded(false)
              }}
              data-testid="action-find-officials"
            >
              <UserCheck className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wide">Officials</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
              onClick={() => {
                onVoterStatus()
                setIsExpanded(false)
              }}
              data-testid="action-voter-status"
            >
              <Vote className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wide">Voter</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
              onClick={() => {
                onTakePosition()
                setIsExpanded(false)
              }}
              data-testid="action-take-position"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wide">Position</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
              onClick={() => {
                onReportIssue()
                setIsExpanded(false)
              }}
              data-testid="action-report-issue"
            >
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wide">Report</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

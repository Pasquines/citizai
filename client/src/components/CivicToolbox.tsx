import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { UserCheck, Vote, MessageSquarePlus, AlertTriangle, Users, CheckCircle } from "lucide-react"

interface CivicToolboxProps {
  onFindOfficials?: () => void
  onCheckVoterStatus?: () => void
  onTakePosition?: () => void
  onReportIssue?: () => void
}

export default function CivicToolbox({ 
  onFindOfficials,
  onCheckVoterStatus, 
  onTakePosition,
  onReportIssue 
}: CivicToolboxProps) {
  return (
    <Card className="mb-6">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Users className="h-5 w-5 text-primary" />
          Civic Action Center
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-auto py-4 px-3 hover-elevate"
            onClick={onFindOfficials}
            data-testid="button-find-officials"
          >
            <UserCheck className="h-6 w-6 text-primary" />
            <div className="text-center">
              <div className="font-medium text-sm">Find Officials</div>
              <div className="text-xs text-muted-foreground">Locate your representatives</div>
            </div>
          </Button>

          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-auto py-4 px-3 hover-elevate"
            onClick={onCheckVoterStatus}
            data-testid="button-check-voter-status"
          >
            <Vote className="h-6 w-6 text-primary" />
            <div className="text-center">
              <div className="font-medium text-sm">Check Voter Status</div>
              <div className="text-xs text-muted-foreground">Verify registration</div>
            </div>
          </Button>

          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-auto py-4 px-3 hover-elevate"
            onClick={onTakePosition}
            data-testid="button-take-position"
          >
            <MessageSquarePlus className="h-6 w-6 text-primary" />
            <div className="text-center">
              <div className="font-medium text-sm">Take Position</div>
              <div className="text-xs text-muted-foreground">Share your stance</div>
            </div>
          </Button>

          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-auto py-4 px-3 hover-elevate"
            onClick={onReportIssue}
            data-testid="button-report-issue"
          >
            <AlertTriangle className="h-6 w-6 text-primary" />
            <div className="text-center">
              <div className="font-medium text-sm">Report Issue</div>
              <div className="text-xs text-muted-foreground">Get help reporting</div>
            </div>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
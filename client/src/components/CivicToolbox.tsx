import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { UserCheck, Vote, MessageSquarePlus, AlertTriangle, Users, CheckCircle, HelpCircle, Send } from "lucide-react"
import { useUser } from "@/contexts/UserContext"
import { apiRequest } from "@/lib/queryClient"
import { useToast } from "@/hooks/use-toast"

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
  const { user } = useUser();
  const { toast } = useToast();
  const [helpQuestion, setHelpQuestion] = useState("");
  const [helpAnswer, setHelpAnswer] = useState("");

  const civicHelpMutation = useMutation({
    mutationFn: async (question: string) => {
      const response = await apiRequest('/api/civic-help', {
        method: 'POST',
        body: { 
          question,
          userId: user?.id 
        }
      });
      return response.json();
    },
    onSuccess: (data) => {
      setHelpAnswer(data.answer);
    },
    onError: (error) => {
      console.error('Failed to get civic help:', error);
      toast({
        title: "Error",
        description: "Sorry, I couldn't get an answer at this time. Please try again later.",
        variant: "destructive"
      });
    }
  });

  const handleAskHelp = async () => {
    if (!helpQuestion.trim() || civicHelpMutation.isPending) return;
    setHelpAnswer("");
    civicHelpMutation.mutate(helpQuestion);
  };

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
              <div className="text-xs text-muted-foreground">Your representatives</div>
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

        {/* Civic Help AI Section */}
        <div className="mt-6 pt-6 border-t">
          <div className="flex items-center gap-2 mb-3">
            <HelpCircle className="h-5 w-5 text-primary" />
            <h3 className="font-medium">Need Help?</h3>
          </div>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder="Ask about civic resources, services, or how to take action..."
                value={helpQuestion}
                onChange={(e) => setHelpQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAskHelp()}
                disabled={civicHelpMutation.isPending}
                data-testid="input-civic-help"
              />
              <Button
                onClick={handleAskHelp}
                disabled={!helpQuestion.trim() || civicHelpMutation.isPending}
                size="icon"
                data-testid="button-civic-help-submit"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            {helpAnswer && (
              <div 
                className="bg-muted p-3 rounded-md text-sm"
                data-testid="text-civic-help-answer"
              >
                {helpAnswer}
              </div>
            )}
            {civicHelpMutation.isPending && (
              <div className="text-sm text-muted-foreground" data-testid="text-civic-help-loading">
                Getting help...
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
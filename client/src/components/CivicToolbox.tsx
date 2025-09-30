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
import { t, type Language } from "@/lib/translations"

interface CivicToolboxProps {
  onFindOfficials?: () => void
  onCheckVoterStatus?: () => void
  onTakePosition?: () => void
  onReportIssue?: () => void
  userLanguage?: string
}

export default function CivicToolbox({ 
  onFindOfficials,
  onCheckVoterStatus, 
  onTakePosition,
  onReportIssue,
  userLanguage
}: CivicToolboxProps) {
  const { user } = useUser();
  const { toast } = useToast();
  const lang = (userLanguage as Language) || 'en';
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
          {t('civicActionCenter', lang)}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Civic Help AI Section - Moved to top */}
        <div className="mb-6 bg-muted/50 p-4 rounded-lg">
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                placeholder={t('iNeedHelpWith', lang)}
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
                className="bg-background p-3 rounded-md text-sm"
                data-testid="text-civic-help-answer"
              >
                {helpAnswer}
              </div>
            )}
            {civicHelpMutation.isPending && (
              <div className="text-sm text-muted-foreground" data-testid="text-civic-help-loading">
                {t('gettingHelp', lang)}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Button
            variant="outline"
            className="flex flex-col items-center gap-2 h-auto py-4 px-3 hover-elevate"
            onClick={onFindOfficials}
            data-testid="button-find-officials"
          >
            <UserCheck className="h-6 w-6 text-primary" />
            <div className="text-center">
              <div className="font-medium text-sm">{t('findOfficials', lang)}</div>
              <div className="text-xs text-muted-foreground">{t('yourRepresentatives', lang)}</div>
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
              <div className="font-medium text-sm">{t('checkVoterStatus', lang)}</div>
              <div className="text-xs text-muted-foreground">{t('verifyRegistration', lang)}</div>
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
              <div className="font-medium text-sm">{t('takePosition', lang)}</div>
              <div className="text-xs text-muted-foreground">{t('shareYourStance', lang)}</div>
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
              <div className="font-medium text-sm">{t('reportIssue', lang)}</div>
              <div className="text-xs text-muted-foreground">{t('getHelpReporting', lang)}</div>
            </div>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
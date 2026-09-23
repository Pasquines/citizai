import { useState, useEffect, useRef } from "react"
import { useMutation } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { UserCheck, Vote, MessageSquarePlus, AlertTriangle, Users, CheckCircle, HelpCircle, Send, FileText, MessageCircle, ShieldCheck, Mail } from "lucide-react"
import { apiRequest } from "@/lib/queryClient"
import { useToast } from "@/hooks/use-toast"
import { t, type Language } from "@/lib/translations"

interface CivicToolboxProps {
  onFindOfficials?: () => void
  onCheckVoterStatus?: () => void
  onTakePosition?: () => void
  onReportIssue?: () => void
  onSearchBills?: () => void
  onOpenChat?: () => void
  onFactCheck?: () => void
  onWriteLetter?: () => void
  onStartPetition?: () => void
  userLanguage?: string
  userId?: string
  userLocation?: string
  onAddLocation?: () => void
}

export default function CivicToolbox({ 
  onFindOfficials,
  onCheckVoterStatus, 
  onTakePosition,
  onReportIssue,
  onSearchBills,
  onOpenChat,
  onFactCheck,
  onWriteLetter,
  onStartPetition,
  userLanguage,
  userId,
  userLocation,
  onAddLocation,
}: CivicToolboxProps) {
  const { toast } = useToast();
  const lang = (userLanguage as Language) || 'en';
  const [helpQuestion, setHelpQuestion] = useState("");
  const [helpAnswer, setHelpAnswer] = useState("");
  const [isMinimized, setIsMinimized] = useState(false);
  const toolboxRef = useRef<HTMLDivElement>(null);
  const [initialOffset, setInitialOffset] = useState(0);

  const civicHelpMutation = useMutation({
    mutationFn: async (question: string) => {
      const response = await apiRequest('POST', '/api/civic-help', { 
        question,
        userId 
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
    if (!helpQuestion.trim() || civicHelpMutation.isPending || !userLocation?.trim()) return;
    setHelpAnswer("");
    civicHelpMutation.mutate(helpQuestion);
  };

  // Track scroll position for sticky behavior
  useEffect(() => {
    const handleScroll = () => {
      if (toolboxRef.current) {
        const rect = toolboxRef.current.getBoundingClientRect();
        const headerHeight = 72; // Approximate header height
        
        // Get initial offset on first render
        if (initialOffset === 0 && rect.top > 0) {
          setInitialOffset(rect.top + window.scrollY);
        }
        
        // Minimize when scrolled past the toolbox
        if (window.scrollY > initialOffset - headerHeight && initialOffset > 0) {
          setIsMinimized(true);
        } else {
          setIsMinimized(false);
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Check initial state
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [initialOffset]);

  return (
    <div ref={toolboxRef} className="mb-6">
      <Card 
        className={`
          transition-all duration-300 ease-in-out
          ${isMinimized ? 'fixed top-20 left-0 right-0 z-50 mx-auto max-w-4xl shadow-lg' : ''}
        `}
        style={{
          transform: isMinimized ? 'translateY(0)' : 'none',
        }}
      >
        <CardHeader 
          className={`
            pb-4 transition-all duration-300 ease-in-out overflow-hidden
            ${isMinimized ? 'max-h-0 opacity-0 py-0' : 'max-h-20 opacity-100'}
          `}
        >
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-primary" />
            {t('civicActionCenter', lang)}
          </CardTitle>
        </CardHeader>
        <CardContent 
          className={`
            transition-all duration-300 ease-in-out
            ${isMinimized ? 'py-3' : ''}
          `}
        >
          <div 
            className={`
              transition-all duration-300 ease-in-out
              ${isMinimized 
                ? 'flex items-center gap-3' 
                : 'mb-6'
              }
            `}
          >
            {/* Help input section */}
            <div 
              className={`
                bg-muted/50 rounded-lg transition-all duration-300 ease-in-out
                ${isMinimized 
                  ? 'flex-1 p-2' 
                  : 'p-4'
                }
              `}
            >
              <div className="space-y-3">
                {!userLocation?.trim() && (
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span>Add your location to see local resources</span>
                    {onAddLocation && <Button size="sm" variant="outline" onClick={onAddLocation}>Add location</Button>}
                  </div>
                )}
                <div className="flex gap-2">
                  <Input
                    placeholder={t('iNeedHelpWith', lang)}
                    value={helpQuestion}
                    onChange={(e) => setHelpQuestion(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAskHelp()}
                    disabled={civicHelpMutation.isPending}
                    data-testid="input-civic-help"
                    className={`
                      transition-all duration-300 ease-in-out
                      ${isMinimized ? 'h-9' : ''}
                    `}
                  />
                  <Button
                    onClick={handleAskHelp}
                    disabled={!helpQuestion.trim() || civicHelpMutation.isPending || !userLocation?.trim()}
                    size="icon"
                    data-testid="button-civic-help-submit"
                    className={`
                      transition-all duration-300 ease-in-out
                      ${isMinimized ? 'h-9 w-9' : ''}
                    `}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
                {!isMinimized && helpAnswer && (
                  <div 
                    className="bg-background p-3 rounded-md text-sm"
                    data-testid="text-civic-help-answer"
                  >
                    {helpAnswer}
                  </div>
                )}
                {!isMinimized && civicHelpMutation.isPending && (
                  <div className="text-sm text-muted-foreground" data-testid="text-civic-help-loading">
                    {t('gettingHelp', lang)}
                  </div>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div 
              className={`
                transition-all duration-300 ease-in-out
                ${isMinimized 
                  ? 'flex gap-2' 
                  : 'grid grid-cols-2 md:grid-cols-3 gap-3'
                }
              `}
            >
              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onFindOfficials}
                data-testid="button-find-officials"
                title={isMinimized ? t('findOfficials', lang) : undefined}
                aria-label={isMinimized ? t('findOfficials', lang) : undefined}
              >
                <UserCheck className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{t('findOfficials', lang)}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{t('yourRepresentatives', lang)}</div>
                  </div>
                )}
              </Button>

              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onCheckVoterStatus}
                data-testid="button-check-voter-status"
                title={isMinimized ? t('checkVoterStatus', lang) : undefined}
                aria-label={isMinimized ? t('checkVoterStatus', lang) : undefined}
              >
                <Vote className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{t('checkVoterStatus', lang)}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{t('verifyRegistration', lang)}</div>
                  </div>
                )}
              </Button>

              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onTakePosition}
                data-testid="button-take-position"
                title={isMinimized ? t('takePosition', lang) : undefined}
                aria-label={isMinimized ? t('takePosition', lang) : undefined}
              >
                <MessageSquarePlus className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{t('takePosition', lang)}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{t('shareYourStance', lang)}</div>
                  </div>
                )}
              </Button>

              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onReportIssue}
                data-testid="button-report-issue"
                title={isMinimized ? t('reportIssue', lang) : undefined}
                aria-label={isMinimized ? t('reportIssue', lang) : undefined}
              >
                <AlertTriangle className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{t('reportIssue', lang)}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{t('getHelpReporting', lang)}</div>
                  </div>
                )}
              </Button>

              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onSearchBills}
                data-testid="button-search-bills"
                title={isMinimized ? "Search legislation" : undefined}
                aria-label={isMinimized ? "Search legislation" : undefined}
              >
                <FileText className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Buscar leyes' : 'Search bills'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'Legislación federal' : 'Federal legislation'}</div>
                  </div>
                )}
              </Button>

              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onOpenChat}
                data-testid="button-civic-chat"
                title={isMinimized ? "Civic assistant" : undefined}
                aria-label={isMinimized ? "Civic assistant" : undefined}
              >
                <MessageCircle className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Asistente' : 'Civic chat'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'Pregunta lo que quieras' : 'Ask anything'}</div>
                  </div>
                )}
              </Button>

              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onFactCheck}
                data-testid="button-fact-check"
                title={isMinimized ? "Fact-check" : undefined}
                aria-label={isMinimized ? "Fact-check" : undefined}
              >
                <ShieldCheck className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Verificar' : 'Fact-check'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'Verificar afirmaciones' : 'Verify a claim'}</div>
                  </div>
                )}
              </Button>

              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onWriteLetter}
                data-testid="button-write-letter"
                title={isMinimized ? "Write a letter" : undefined}
                aria-label={isMinimized ? "Write a letter" : undefined}
              >
                <Mail className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Escribir carta' : 'Write a letter'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'A tu representante' : 'To your rep'}</div>
                  </div>
                )}
              </Button>

              <Button
                variant="outline"
                className={`
                  hover-elevate transition-all duration-300 ease-in-out w-full
                  ${isMinimized 
                    ? 'h-9 w-9 p-0' 
                    : 'flex flex-col items-center gap-2 h-auto py-4 px-2'
                  }
                `}
                onClick={onStartPetition}
                data-testid="button-start-petition"
                title={isMinimized ? "Start a petition" : undefined}
                aria-label={isMinimized ? "Start a petition" : undefined}
              >
                <FileText className={`text-primary transition-all duration-300 ease-in-out flex-shrink-0 ${isMinimized ? 'h-4 w-4' : 'h-6 w-6'}`} />
                {!isMinimized && (
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Petición' : 'Start a petition'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'Moviliza tu comunidad' : 'Mobilize your community'}</div>
                  </div>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Spacer to prevent content jump when toolbox becomes fixed */}
      {isMinimized && <div className="h-20" />}
    </div>
  )
}

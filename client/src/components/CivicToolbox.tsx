import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { UserCheck, Vote, MessageSquarePlus, AlertTriangle, Users, Send, FileText, MessageCircle, ShieldCheck, Mail } from "lucide-react"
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
  /** Set when the reader chose their own assistant: AI requests open it instead of ours. */
  openOwnAI?: (request: string) => void
  ownAIName?: string
}

export default function CivicToolbox({ 
  openOwnAI,
  ownAIName,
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
}: CivicToolboxProps) {
  const lang = (userLanguage as Language) || 'en';
  const [helpQuestion, setHelpQuestion] = useState("");

  // Citizai doesn't answer open questions with AI; the reader's own assistant can.
  const handleAskHelp = () => {
    if (openOwnAI && helpQuestion.trim()) openOwnAI(helpQuestion);
  };

  return (
    <div className="mb-5" data-testid="dashboard-toolbox">
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-primary" />
            {t('civicActionCenter', lang)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {openOwnAI && (
              <div className="rounded-lg bg-muted/50 p-4">
                <div className="flex gap-2">
                  <Input
                    placeholder={t('iNeedHelpWith', lang)}
                    aria-label={t('iNeedHelpWith', lang)}
                    value={helpQuestion}
                    onChange={(e) => setHelpQuestion(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAskHelp()}
                    data-testid="input-civic-help"
                  />
                  <Button
                    onClick={handleAskHelp}
                    disabled={!helpQuestion.trim()}
                    size="icon"
                    aria-label={lang === 'es' ? `Preguntar en ${ownAIName}` : `Ask in ${ownAIName}`}
                    title={lang === 'es' ? `Se abre en ${ownAIName}` : `Opens in ${ownAIName}`}
                    data-testid="button-civic-help-submit"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="grid min-w-0 grid-cols-2 gap-3 min-[640px]:grid-cols-3" data-testid="toolbox-actions-grid">
              <Button
                variant="outline"
                className="hover-elevate flex h-auto min-w-0 w-full flex-col items-center gap-2 whitespace-normal break-words px-2 py-4"
                onClick={onFindOfficials}
                data-testid="button-find-officials"
              >
                <span className="citizai-toolbox-icon"><UserCheck className="h-6 w-6 flex-shrink-0 text-primary" /></span>
                <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{t('findOfficials', lang)}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{t('yourRepresentatives', lang)}</div>
                  </div>
              </Button>

              <Button
                variant="outline"
                className="hover-elevate flex h-auto min-w-0 w-full flex-col items-center gap-2 whitespace-normal break-words px-2 py-4"
                onClick={onCheckVoterStatus}
                data-testid="button-check-voter-status"
              >
                <span className="citizai-toolbox-icon"><Vote className="h-6 w-6 flex-shrink-0 text-primary" /></span>
                <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{t('checkVoterStatus', lang)}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{t('verifyRegistration', lang)}</div>
                  </div>
              </Button>

              <Button
                variant="outline"
                className="hover-elevate flex h-auto min-w-0 w-full flex-col items-center gap-2 whitespace-normal break-words px-2 py-4"
                onClick={onTakePosition}
                data-testid="button-take-position"
              >
                <span className="citizai-toolbox-icon"><MessageSquarePlus className="h-6 w-6 flex-shrink-0 text-primary" /></span>
                <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{t('takePosition', lang)}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{t('shareYourStance', lang)}</div>
                  </div>
              </Button>

              <Button
                variant="outline"
                className="hover-elevate flex h-auto min-w-0 w-full flex-col items-center gap-2 whitespace-normal break-words px-2 py-4"
                onClick={onReportIssue}
                data-testid="button-report-issue"
              >
                <span className="citizai-toolbox-icon"><AlertTriangle className="h-6 w-6 flex-shrink-0 text-primary" /></span>
                <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{t('reportIssue', lang)}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{(lang === 'es' ? 'Guarda un registro' : 'Keep a record')}</div>
                  </div>
              </Button>

              <Button
                variant="outline"
                className="hover-elevate flex h-auto min-w-0 w-full flex-col items-center gap-2 whitespace-normal break-words px-2 py-4"
                onClick={onSearchBills}
                data-testid="button-search-bills"
              >
                <span className="citizai-toolbox-icon"><FileText className="h-6 w-6 flex-shrink-0 text-primary" /></span>
                <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Leyes y casos' : 'Laws & cases'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'Proyectos, reglas, tribunales' : 'Bills, rules, court cases'}</div>
                  </div>
              </Button>

              <Button
                variant="outline"
                className="hover-elevate flex h-auto min-w-0 w-full flex-col items-center gap-2 whitespace-normal break-words px-2 py-4"
                onClick={onOpenChat}
                data-testid="button-civic-chat"
              >
                <span className="citizai-toolbox-icon"><MessageCircle className="h-6 w-6 flex-shrink-0 text-primary" /></span>
                <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Pregunta a tu IA' : 'Ask your AI'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'En tu asistente' : 'In the assistant you use'}</div>
                  </div>
              </Button>

              {false && <Button
                variant="outline"
                className="hover-elevate flex h-auto w-full flex-col items-center gap-2 px-2 py-4"
                onClick={onFactCheck}
                data-testid="button-fact-check"
              >
                <ShieldCheck className="h-6 w-6 flex-shrink-0 text-primary" />
                {
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Verificar' : 'Fact-check'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'Verificar afirmaciones' : 'Verify a claim'}</div>
                  </div>
                }
              </Button>}

              {false && <Button
                variant="outline"
                className="hover-elevate flex h-auto w-full flex-col items-center gap-2 px-2 py-4"
                onClick={onWriteLetter}
                data-testid="button-write-letter"
              >
                <Mail className="h-6 w-6 flex-shrink-0 text-primary" />
                {
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Escribir carta' : 'Write a letter'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'A tu representante' : 'To your rep'}</div>
                  </div>
                }
              </Button>}

              {false && <Button
                variant="outline"
                className="hover-elevate flex h-auto w-full flex-col items-center gap-2 px-2 py-4"
                onClick={onStartPetition}
                data-testid="button-start-petition"
              >
                <FileText className="h-6 w-6 flex-shrink-0 text-primary" />
                {
                  <div className="text-center w-full min-w-0">
                    <div className="font-medium text-xs leading-tight break-words">{lang === 'es' ? 'Petición' : 'Start a petition'}</div>
                    <div className="text-xs text-muted-foreground leading-tight break-words mt-0.5">{lang === 'es' ? 'Moviliza tu comunidad' : 'Mobilize your community'}</div>
                  </div>
                }
              </Button>}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

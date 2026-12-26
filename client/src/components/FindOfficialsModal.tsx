import { useState } from "react"
import { useAiOff } from "@/lib/ai-off"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { UserCheck, MapPin, ExternalLink, Search, Building, Globe, RefreshCw, Mail, Copy, CheckCheck, ChevronDown, ChevronUp, Sparkles, Phone } from "lucide-react"
import { useQuery, useMutation } from "@tanstack/react-query"
import { useToast } from "@/hooks/use-toast"
import { apiRequest } from "@/lib/queryClient"
import type { CivicPosition } from "@shared/schema"
import { locationJurisdiction } from "@shared/legislation"
import DcAncCard from "@/components/DcAncCard"
import LocalGovernmentCard from "@/components/LocalGovernmentCard"
import TribalNationsCard from "@/components/TribalNationsCard"

interface FindOfficialsModalProps {
  isOpen: boolean
  onClose: () => void
  userLocation?: {
    city: string
    state: string
  }
  userId?: string
  onAddLocation?: () => void
  /** The reader's saved street address; DC readers get their ANC from it. */
  streetAddress?: string
  onEditAddress?: () => void
}

type MyOfficials = {
  basis: "address" | "zip" | "town" | "at-large" | "none"
  district: string | null
  officials: Array<{ name: string; office: string; phone: string | null; contactUrl: string | null; website: string | null }>
}
type OfficialRow = { name: string; title: string; phone: string | null; contactUrl: string | null; website: string | null }

const BASIS_NOTE: Partial<Record<MyOfficials["basis"], string>> = {
  address: "Your district comes from your street address (US Census Bureau).",
  zip: "Your district comes from the center of your ZIP code (US Census Bureau). If you live near a district line, confirm with your address at house.gov.",
  town: "Your district comes from the center of your town (US Census Bureau). If you live near a district line, confirm with your address at house.gov.",
  none: "We couldn't place your district. Find your representative with your address at house.gov.",
}

const lookupTools = [
  {
    name: "USA.gov representative lookup",
    description: "Find your federal, state, and local elected officials",
    url: "https://www.usa.gov/elected-officials",
    icon: Building,
  },
  {
    name: "Vote Smart",
    description: "Information on elected officials",
    url: "https://justfacts.votesmart.org/officials",
    icon: Search,
  },
  {
    name: "Congress.gov",
    description: "Find your members of Congress",
    url: "https://www.congress.gov/members/find-your-member",
    icon: Globe,
  },
]

const PR_LINKS = [
  // Checked Dec. 2, 2026 (the old URLs returned 404).
  { label: "PR Senate members", url: "https://senado.pr.gov/senadores" },
  { label: "PR House members", url: "https://www.camara.pr.gov/representante/" },
]

const stanceLabels: Record<string, string> = {
  'strongly-support': 'strongly support',
  'support': 'support',
  'neutral': 'am neutral on',
  'oppose': 'oppose',
  'strongly-oppose': 'strongly oppose',
}

function buildEmailDraft(official: { name: string; title: string }, positions: CivicPosition[], location: string): string {
  const greeting = `Dear ${official.title} ${official.name.split(' ').slice(-1)[0]},`

  let body: string
  if (positions.length === 0) {
    body = `I am writing to you as a constituent from ${location} to share my civic concerns and encourage continued engagement with our community.\n\nI would appreciate the opportunity to learn more about your work on issues affecting our community and how I can stay involved.`
  } else {
    const positionLines = positions
      .slice(0, 3)
      .map(p => `• I ${stanceLabels[p.stance] ?? p.stance} ${p.issue}${p.reasoning ? `: ${p.reasoning}` : '.'}`)
      .join('\n')

    body = `I am writing to you as a constituent from ${location} to share my views on several important issues:\n\n${positionLines}\n\nI encourage you to consider these perspectives as you represent our community. I look forward to hearing about your position on these matters.`
  }

  return `${greeting}\n\n${body}\n\nThank you for your public service.\n\nA constituent from ${location}`
}

export default function FindOfficialsModal({ isOpen, onClose, userLocation, userId, onAddLocation, streetAddress, onEditAddress }: FindOfficialsModalProps) {
  const state = userLocation?.state ?? ""
  const location = userLocation ? [userLocation.city, userLocation.state].filter(Boolean).join(", ") : ""
  const { toast } = useToast()
  const aiOff = useAiOff()

  const [composingFor, setComposingFor] = useState<string | null>(null)
  const [draftText, setDraftText] = useState("")
  const [copied, setCopied] = useState(false)
  const [currentOfficial, setCurrentOfficial] = useState<{ name: string; title: string } | null>(null)
  const [enhancementError, setEnhancementError] = useState(false)

  const enhanceMutation = useMutation({
    mutationFn: async () => {
      if (!currentOfficial) throw new Error("No official selected")
      const res = await apiRequest("POST", "/api/civic/enhance-message", {
        draft: draftText,
        officialName: currentOfficial.name,
        officialTitle: currentOfficial.title,
        ...(location ? { location } : {}),
        positions,
      })
      return res.json()
    },
    onSuccess: (data) => {
      if (!data.enhanced) throw new Error("No enhanced message returned")
      setDraftText(data.enhanced)
      toast({ title: "Message enhanced by AI", description: "Review the improved draft before sending." })
    },
    onMutate: () => {
      setEnhancementError(false)
      setDraftText("")
    },
    onError: () => {
      setEnhancementError(true)
      toast({ title: "Could not enhance message", variant: "destructive" })
    },
  })

  // Members of Congress for the reader's district, from the House Clerk's and the Senate's
  // official lists (district from the Census Bureau). Governors still come from Wikidata.
  const { data: mine, isLoading: mineLoading, isError: mineError } = useQuery<MyOfficials>({
    queryKey: ["/api/officials/mine", location],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/officials/mine")
      if (!res.ok) throw new Error(`Failed to load officials: ${res.status}`)
      return res.json()
    },
    enabled: isOpen && !!state,
    staleTime: 60 * 60 * 1000,
    retry: 1,
  })
  const { data: wikidata = [], isLoading: wikidataLoading } = useQuery<Array<{ name: string; title: string; website?: string | null }>>({
    queryKey: ["/api/civic/officials", state],
    queryFn: async () => {
      if (!state) return []
      const res = await apiRequest("GET", `/api/civic/officials?state=${encodeURIComponent(state)}`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: isOpen && !!state,
    staleTime: 24 * 60 * 60 * 1000,
    retry: 1,
  })
  const officials: OfficialRow[] = [
    ...(mine?.officials ?? []).map(o => ({ name: o.name, title: o.office, phone: o.phone, contactUrl: o.contactUrl, website: o.website })),
    // The governor (DC: the mayor, from DC's own sources), plus anyone listed as taking office soon.
    ...wikidata.filter(o => /governor|mayor/i.test(o.title)).filter((o, i) => i === 0 || /-elect/i.test(o.title))
      .map(o => ({ name: o.name, title: o.title, phone: null, contactUrl: null, website: o.website ?? null })),
  ]
  const isLoading = mineLoading && wikidataLoading
  const isError = mineError && officials.length === 0

  const { data: positions = [] } = useQuery<CivicPosition[]>({
    queryKey: ['/api/user', userId, 'positions'],
    queryFn: async () => {
      if (!userId) return []
      const res = await apiRequest("GET", `/api/user/${userId}/positions`)
      if (!res.ok) return []
      return res.json()
    },
    enabled: isOpen && !!userId,
    staleTime: 5 * 60 * 1000,
  })

  const handleDraftMessage = (official: { name: string; title: string }) => {
    const key = official.name
    if (composingFor === key) {
      setComposingFor(null)
      return
    }
    const draft = buildEmailDraft(official, positions, location)
    setDraftText(draft)
    setComposingFor(key)
    setCurrentOfficial(official)
    setCopied(false)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftText)
      setCopied(true)
      toast({ title: "Copied to clipboard", description: "Paste this into your email client." })
      setTimeout(() => setCopied(false), 3000)
    } catch {
      toast({ title: "Could not copy", variant: "destructive" })
    }
  }

  const handleEmailClient = (official: { name: string; title: string }) => {
    const subject = encodeURIComponent(`Message from a constituent in ${location}`)
    const body = encodeURIComponent(draftText)
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank')
  }

  const hasOfficials = !isLoading && !isError && officials.length > 0
  const isPuertoRico = state.toLowerCase().includes("puerto rico")

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="modal-find-officials">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-[#0A3161]" />
            Find your elected officials
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {userLocation && (
            <Card className="bg-muted/30">
              <CardContent className="pt-4">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>Your location: {location}</span>
                </div>
              </CardContent>
            </Card>
          )}
          {!userLocation && (
            <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
              <CardContent className="pt-4 flex items-center justify-between gap-3">
                <p className="text-sm">Add your location to see local resources</p>
                {onAddLocation && (
                  <Button variant="outline" size="sm" onClick={onAddLocation}>
                    Add location
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {state && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  Your officials
                  {isLoading && <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isLoading && (
                  <>
                    <Skeleton className="h-16 w-full rounded-md" />
                    <Skeleton className="h-16 w-full rounded-md" />
                  </>
                )}

                {!isLoading && isError && (
                  <p className="text-sm text-muted-foreground">
                    Could not load live data. Use the lookup tools below to find your officials.
                  </p>
                )}

                {!isLoading && !isError && officials.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No officeholder data found for {state}. Use the lookup tools below.
                  </p>
                )}

                {hasOfficials && officials.map((official, index) => (
                  <div key={index} className="rounded-md bg-muted/30 overflow-hidden">
                    <div className="flex items-center justify-between gap-3 p-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium">{official.name}</h3>
                        <Badge variant="secondary" className="mt-1 text-xs">{official.title}</Badge>
                        {(official.phone || official.contactUrl || official.website) && (
                          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                            {official.phone && (
                              <a href={`tel:${official.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-8 items-center gap-1.5 text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                                <Phone className="h-3.5 w-3.5" aria-hidden="true" />{official.phone}
                              </a>
                            )}
                            {official.contactUrl && (
                              <a href={official.contactUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1.5 text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                                {/house\.gov\/representatives/.test(official.contactUrl) ? "Contact (house.gov)" : "Contact form"}
                                <ExternalLink className="h-3 w-3" aria-label="opens in a new tab" />
                              </a>
                            )}
                            {official.website && !official.contactUrl && (
                              <a href={official.website} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1.5 text-[#0A3161] underline underline-offset-4 dark:text-blue-300">
                                Official website
                                <ExternalLink className="h-3 w-3" aria-label="opens in a new tab" />
                              </a>
                            )}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDraftMessage(official)}
                        data-testid={`button-contact-official-${index}`}
                        className="flex-shrink-0 gap-2"
                      >
                        <Mail className="h-4 w-4" />
                        <span className="sr-only sm:not-sr-only">Draft message</span>
                        {composingFor === official.name
                          ? <ChevronUp className="h-3 w-3" />
                          : <ChevronDown className="h-3 w-3" />}
                      </Button>
                    </div>

                    {composingFor === official.name && (
                      <div className="border-t px-3 pb-3 pt-3 space-y-3 bg-background/60" data-testid={`composer-${index}`}>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <Label className="text-sm font-medium">
                            Draft message to {official.name}
                            {positions.length > 0 && (
                              <span className="font-normal text-muted-foreground ml-1">
                                — based on your {positions.length} saved position{positions.length !== 1 ? 's' : ''}
                              </span>
                            )}
                          </Label>
                        </div>
                        <Textarea
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          rows={10}
                          className="text-sm font-mono"
                          data-testid={`textarea-draft-${index}`}
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCopy}
                            data-testid={`button-copy-draft-${index}`}
                            className="gap-2"
                          >
                            {copied ? <CheckCheck className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            {copied ? "Copied!" : "Copy"}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleEmailClient(official)}
                            data-testid={`button-open-email-${index}`}
                            className="gap-2"
                          >
                            <Mail className="h-4 w-4" />
                            Open in email app
                          </Button>
                          {!aiOff && <Button
                            variant="outline"
                            size="sm"
                            onClick={() => enhanceMutation.mutate()}
                            disabled={enhanceMutation.isPending}
                            data-testid={`button-enhance-${index}`}
                            className="gap-2"
                            title="AI rewords what you wrote; it won't add facts"
                          >
                            <Sparkles className={`h-4 w-4 ${enhanceMutation.isPending ? "animate-pulse" : ""}`} />
                            {enhanceMutation.isPending ? "Enhancing…" : "Enhance with AI"}
                          </Button>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Edit the message before sending. "Enhance with AI" only rewords what you wrote; it won't add facts.
                        </p>
                        {enhancementError && (
                          <p className="text-sm text-destructive" role="alert">
                            Couldn't generate a reliable answer. Please try again.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {mine && BASIS_NOTE[mine.basis] && (
                  <p className="text-xs text-muted-foreground" data-testid="officials-basis">
                    {BASIS_NOTE[mine.basis]}{" "}
                    {mine.basis !== "address" && (
                      <a href="https://www.house.gov/representatives/find-your-representative" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">house.gov</a>
                    )}
                  </p>
                )}

                {isPuertoRico && (
                  <div className="pt-2 flex flex-col gap-2">
                    {PR_LINKS.map((link) => (
                      <Button
                        key={link.url}
                        variant="outline"
                        className="w-full justify-start gap-2"
                        onClick={() => window.open(link.url, "_blank")}
                      >
                        <ExternalLink className="h-4 w-4" />
                        {link.label}
                      </Button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <DcAncCard enabled={isOpen && locationJurisdiction(location) === "dc"} addressKey={streetAddress} onEditAddress={onEditAddress} />
          <LocalGovernmentCard
            enabled={isOpen && ["pr", "gu", "vi", "mp", "as"].includes(locationJurisdiction(location) ?? "")}
            placeKey={location}
            onAddLocation={onAddLocation}
          />
          <TribalNationsCard
            enabled={isOpen && ["dc", "md", "va"].includes(locationJurisdiction(location) ?? "")}
            placeKey={location}
          />

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Official lookup tools</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground mb-4">
                Use these resources to find detailed information about your representatives:
              </p>
              {lookupTools.map((tool) => (
                <a
                  key={tool.url}
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 rounded-md border hover-elevate"
                >
                  <div className="flex items-center gap-3">
                    <tool.icon className="h-5 w-5 text-[#0A3161]" />
                    <div>
                      <p className="font-medium">{tool.name}</p>
                      <p className="text-sm text-muted-foreground">{tool.description}</p>
                    </div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </a>
              ))}
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm">
                <UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span>
                  Members of Congress come from the official lists of the{" "}
                  <a href="https://clerk.house.gov/Members" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">House Clerk</a> and the{" "}
                  <a href="https://www.senate.gov/senators/senators-contact.htm" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Senate</a>. Governors come from Wikidata.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end pt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

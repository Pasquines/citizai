import { useState } from "react"
import { useLocation } from "wouter"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { CountBadge } from "@/components/ui/count-badge"
import { ArrowLeft, HelpCircle, Search, ExternalLink, MessageCircle, Book, Users, ChevronDown, ChevronUp, Share2, Copy, CheckCheck, GraduationCap } from "lucide-react"
import CivicQuiz from "@/components/CivicQuiz"
import CivicNewsletterSignup from "@/components/CivicNewsletterSignup"
import CivicEmergencyContacts from "@/components/CivicEmergencyContacts"
import CivicPowerRanking from "@/components/CivicPowerRanking"
import CivicParticipationMap from "@/components/CivicParticipationMap"
import CivicBillOfRights from "@/components/CivicBillOfRights"
import CivicMediaLiteracy from "@/components/CivicMediaLiteracy"
import CivicLocalNewsMap from "@/components/CivicLocalNewsMap"
import CivicMeetingFinder from "@/components/CivicMeetingFinder"
import CivicRightsGuide from "@/components/CivicRightsGuide"
import CivicPolicyExplainer from "@/components/CivicPolicyExplainer"
import CivicCandidateCompare from "@/components/CivicCandidateCompare"
import CivicPartyFinder from "@/components/CivicPartyFinder"
import CivicContactDirectory from "@/components/CivicContactDirectory"
import CivicVotingGuideStatic from "@/components/CivicVotingGuideStatic"
import CivicAmendmentTracker from "@/components/CivicAmendmentTracker"
import CivicLegislatorSearch from "@/components/CivicLegislatorSearch"
import CivicCivicQuiz from "@/components/CivicCivicQuiz"
import CivicHistoricalTimeline from "@/components/CivicHistoricalTimeline"
import CivicNewsSource from "@/components/CivicNewsSource"
import { useUser } from "@clerk/react"
import { useQuery } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { InterfaceLanguageProvider, useInterfaceCopy } from "@/lib/interface-language"

const faqItems = [
  {
    category: "Getting started",
    question: "How do I find my elected officials?",
    answer: "Use the 'Find Officials' button in the Civic Action Center on your dashboard. Your officials are loaded based on your location and sourced live from Wikidata. You can also draft messages to your officials directly from the Find Officials modal."
  },
  {
    category: "Getting started",
    question: "How does the personalized feed work?",
    answer: "Your 'For You' feed is curated based on the interests and location you set during onboarding. You can update your interests anytime in Settings. The 'Discover' tab shows all recent civic news regardless of your interests. You can also filter by topic using the chips above the feed."
  },
  {
    category: "Getting started",
    question: "How do I search for articles?",
    answer: "Use the search bar at the top of the feed on your dashboard. It filters both your 'For You' and 'Discover' feeds in real time by title, summary, source, or matched interests. Clear the search box to see all articles again."
  },
  {
    category: "Voting & registration",
    question: "How do I check my voter registration status?",
    answer: "Use the 'Voter Status' tool in the Civic Action Center. You'll be directed to your state's official voter registration lookup. You can also save your voter registration expiry date in your Civic Profile so Citizai can remind you when it's coming up."
  },
  {
    category: "Voting & registration",
    question: "How do I register to vote?",
    answer: "Visit vote.gov — the official US voter registration site. You can register online in most states, or download and mail a paper form. Most states require registration 15–30 days before an election, so register early."
  },
  {
    category: "Voting & registration",
    question: "Where do I vote on election day?",
    answer: "Visit vote.gov or your state's Secretary of State website to find your polling location. Many states also offer early voting and vote-by-mail options. Check your state's election website for specific dates and requirements."
  },
  {
    category: "Civic tools",
    question: "How do I save articles for later?",
    answer: "Click the bookmark icon on any article card to add it to your reading list. Access all saved articles by clicking 'Saved articles' in the sidebar or mobile menu. Saved articles persist across sessions."
  },
  {
    category: "Civic tools",
    question: "How do I follow an issue?",
    answer: "Click the bell icon on an article card to follow that issue. Following an issue helps personalize your feed so you'll see more content on related topics. Your followed issues are also used to draft personalized messages to your representatives."
  },
  {
    category: "Civic tools",
    question: "What is the 'Take Position' tool?",
    answer: "The Take Position tool lets you record your stance (strongly support, support, neutral, oppose, or strongly oppose) on any civic issue, along with your reasoning. These saved positions are used to automatically draft personalized messages to your elected officials when you use the Find Officials tool."
  },
  {
    category: "Civic tools",
    question: "How do I report a community issue?",
    answer: "Click 'Report Issue' in the Civic Action Center. Describe the issue and receive AI-powered guidance on which agency or department to contact. You can save reports to track them on your 'My Actions' page."
  },
  {
    category: "Civic tools",
    question: "How do I search for bills?",
    answer: "Click 'Laws & cases' in the Civic Action Center or sidebar. On the Bills tab, pick a legislature (Congress, DC, Puerto Rico, the US Virgin Islands, Guam, the Northern Mariana Islands, American Samoa, Maryland or Virginia), and enter a topic. Results come from official legislative records and link to the official source. The Federal rules tab searches the Federal Register, including documents open for public comment, and the Court cases tab searches court opinions."
  },
  {
    category: "Civic tools",
    question: "What is the Civic Chat?",
    answer: "The Civic Chat is an AI assistant that answers questions about government, voting, civic processes, and community engagement. It maintains conversation history within a session so you can ask follow-up questions. It's aware of your location and can give location-specific guidance."
  },
  {
    category: "AI features",
    question: "What is the 'How does this impact me?' button?",
    answer: "This button uses Google Gemini AI to generate a personalized summary of any article — explaining how the news is relevant to you based on your location and interests. The AI analyzes the civic impact and provides actionable context."
  },
  {
    category: "AI features",
    question: "What is the civic digest?",
    answer: "The digest is a personalized weekly summary of the most relevant civic news for you. It includes top stories matched to your interests, plus a recommended civic action. Generate it on demand from your dashboard, or refresh it to get updated summaries."
  },
  {
    category: "Settings",
    question: "How do I change my language?",
    answer: "Go to Settings (the gear icon in the header or sidebar) and change your preferred language. Citizai supports English and Spanish. The interface, AI summaries, and civic chat will all respond in your chosen language."
  },
  {
    category: "Settings",
    question: "What is the Civic Profile?",
    answer: "Your Civic Profile stores additional details like your street address, occupation, party affiliation, and important expiry dates (voter registration, driver's license). This information is used to personalize your experience and generate reminders. Access it via the Civic Profile button in the sidebar or mobile menu."
  },
  {
    category: "Settings",
    question: "How do I manage my news sources?",
    answer: "Click 'Feeds' in the sidebar to manage your news sources. You can select which RSS sources you want to follow and use the topic filter chips above the feed to narrow your 'For You' feed by subject area."
  },
]

const resourceLinks = [
  { title: "USA.gov", description: "Official guide to government information and services", url: "https://www.usa.gov" },
  { title: "Vote.gov", description: "Voter registration and election information", url: "https://vote.gov" },
  { title: "Congress.gov", description: "Track federal legislation and congressional activity", url: "https://www.congress.gov" },
  { title: "Ballotpedia", description: "Encyclopedia of American politics and elections", url: "https://ballotpedia.org" },
  { title: "GovTrack", description: "Track bills and congressional votes", url: "https://www.govtrack.us" },
]

const CATEGORIES = ["All", "Getting started", "Voting & registration", "Civic tools", "AI features", "Settings"]

export default function HelpCenter() {
  const { user } = useUser()
  const userId = user?.externalId ?? user?.id
  const { data: userProfile } = useQuery<{ language?: string }>({
    queryKey: ["/api/user/preferences", userId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/user/preferences/${userId}`)
      return res.json()
    },
    enabled: !!userId,
  })
  const ui = useInterfaceCopy(userProfile?.language)
  const categories: Record<string, string> = {
    All: "Todas", "Getting started": "Primeros pasos", "Voting & registration": "Votación y registro",
    "Civic tools": "Herramientas cívicas", "AI features": "Funciones de IA", Settings: "Configuración",
  }
  const [, setLocation] = useLocation()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null)

  const filteredFaqs = faqItems.filter((item) => {
    const matchesSearch =
      !searchQuery.trim() ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = selectedCategory === "All" || item.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  return (
    <InterfaceLanguageProvider language={userProfile?.language}>
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="flex items-center gap-4">
          <Button aria-label={ui("Back", "Volver")} variant="ghost" size="icon" onClick={() => setLocation("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#0A3161]" />
            <h1 className="text-xl font-semibold">{ui("Help center", "Centro de ayuda")}</h1>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-3 sm:px-6 py-4 sm:py-8 max-w-4xl">
        <div className="grid gap-6">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={ui("Search help articles…", "Buscar artículos de ayuda…")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-help-search"
            />
          </div>

          {/* Category filter */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={[
                  "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                  selectedCategory === cat
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover-elevate",
                ].join(" ")}
                data-testid={`category-filter-${cat.toLowerCase().replace(/\s/g, "-")}`}
              >
                {ui(cat, categories[cat])}
              </button>
            ))}
          </div>

          {/* FAQ */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-primary" />
                {ui("Frequently asked questions", "Preguntas frecuentes")}
                <CountBadge tone="quiet" count={filteredFaqs.length} showZero className="ml-auto" />
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2" data-motion-list>
              {filteredFaqs.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  {ui(`No results for "${searchQuery}". Try a different search term.`, `No hay resultados para "${searchQuery}". Prueba con otro término de búsqueda.`)}
                </p>
              ) : (
                filteredFaqs.map((faq, index) => (
                  <div key={index} className="border rounded-md overflow-hidden">
                    <button
                      className="w-full text-left px-4 py-3 hover-elevate flex items-start justify-between gap-3"
                      onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
                      data-testid={`faq-toggle-${index}`}
                    >
                      <div className="flex-1 min-w-0">
                        <Badge variant="outline" className="text-xs mb-1.5">
                          {ui(faq.category, categories[faq.category])}
                        </Badge>
                        <p className="font-medium text-sm leading-snug">{faq.question}</p>
                      </div>
                      {expandedFaq === index ? (
                        <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                      )}
                    </button>
                    {expandedFaq === index && (
                      <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed border-t pt-3 bg-muted/30"
                        data-motion="accordion-content" data-state="open" data-testid={`faq-answer-${index}`}>
                        {faq.answer}
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Resources */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Book className="h-5 w-5 text-[#0A3161]" />
                {ui("Helpful resources", "Recursos útiles")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {resourceLinks.map((link, index) => (
                <a
                  key={index}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-md bg-muted/50 hover-elevate"
                >
                  <div>
                    <p className="font-medium text-sm">{link.title}</p>
                    <p className="text-xs text-muted-foreground">{link.description}</p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
                </a>
              ))}
            </CardContent>
          </Card>

          {/* Share Citizai */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-[#B31942]" />
                {ui("Share Citizai", "Compartir Citizai")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {ui("Help others stay informed about their civic life. Share Citizai with friends, family, or your community.", "Ayuda a otras personas a mantenerse informadas sobre la vida cívica. Comparte Citizai con tus amistades, familiares o tu comunidad.")}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => {
                    const url = window.location.origin
                    if (navigator.share) {
                      navigator.share({ title: "Citizai — Google Maps for civic life", url })
                    } else {
                      navigator.clipboard.writeText(url)
                    }
                  }}
                >
                  <Share2 className="h-4 w-4" />
                  {ui("Share", "Compartir")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => {
                    const url = window.location.origin
                    const text = encodeURIComponent(`Check out Citizai — personalized civic news, live officials, and AI civic tools. ${url}`)
                    window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank")
                  }}
                >
                  {ui("Post on X", "Publicar en X")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => {
                    const url = encodeURIComponent(window.location.origin)
                    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, "_blank")
                  }}
                >
                  {ui("Share on Facebook", "Compartir en Facebook")}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Civic Quiz */}
          <CivicQuiz />

          {/* Civic Glossary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-[#0A3161]" />
                {ui("Civic glossary", "Glosario cívico")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { term: "Bicameral", def: "A legislature with two chambers, like the U.S. Congress (Senate + House)." },
                  { term: "Caucus", def: "A meeting of party members to select candidates or decide policy positions." },
                  { term: "Cloture", def: "A Senate procedure to end debate and force a vote, requiring 60 votes." },
                  { term: "Constituent", def: "A resident who lives in an elected official's district and is represented by them." },
                  { term: "Filibuster", def: "Extended debate in the Senate used to delay or block a vote on legislation." },
                  { term: "Gerrymandering", def: "Drawing district boundaries to give one party a political advantage." },
                  { term: "Grassroots", def: "Political activity organized from the community level rather than party leadership." },
                  { term: "Incumbent", def: "A politician who currently holds an office and may be running for reelection." },
                  { term: "Initiative", def: "A process allowing citizens to propose laws by collecting a required number of signatures." },
                  { term: "Lobbyist", def: "A person paid to influence legislators on behalf of an organization or industry." },
                  { term: "Ordinance", def: "A local law passed by a city or county government." },
                  { term: "Quorum", def: "The minimum number of members required to conduct official business in a legislature." },
                  { term: "Ratify", def: "To formally approve and enact a law, treaty, or constitutional amendment." },
                  { term: "Recall", def: "A procedure allowing voters to remove an elected official before their term ends." },
                  { term: "Referendum", def: "A direct vote by the public on a specific policy question or law." },
                  { term: "Veto", def: "The president's or governor's power to reject a bill passed by the legislature." },
                ].map(({ term, def }) => (
                  <div key={term} className="p-3 rounded-md bg-muted/40">
                    <p className="text-sm font-semibold text-foreground">{term}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{def}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <CivicPolicyExplainer />

          <CivicCandidateCompare />

          <CivicPartyFinder />

          <CivicContactDirectory />

          <CivicVotingGuideStatic />

          <CivicAmendmentTracker />

          <CivicLegislatorSearch />

          <CivicCivicQuiz />

          <CivicHistoricalTimeline />

          <CivicNewsSource />

          <CivicRightsGuide />

          <CivicBillOfRights />

          <CivicMediaLiteracy />

          <CivicLocalNewsMap />

          <CivicMeetingFinder />

          <CivicParticipationMap />

          <CivicPowerRanking />

          <CivicEmergencyContacts />

          <CivicNewsletterSignup />

          <CivicMeetingFinder />

          {/* Bottom CTA */}
          <Card className="border-[#0A3161]/20 bg-[#0A3161]/5">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <Users className="h-8 w-8 text-[#0A3161] shrink-0" />
                <div>
                  <p className="font-medium">{ui("Still have questions?", "¿Aún tienes preguntas?")}</p>
                  <p className="text-sm text-muted-foreground">
                    {ui("Try the Civic Chat — your AI-powered civic assistant can answer questions about government, voting, and civic engagement in real time.", "Prueba el chat cívico: tu asistente de IA puede responder preguntas sobre el gobierno, la votación y la participación cívica en tiempo real.")}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        <p className="pt-2 text-center text-sm text-muted-foreground">
          <a href="/about" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {ui("About Citizai", "Acerca de Citizai")}
          </a>
        </p>
      </main>
    </div>
    </InterfaceLanguageProvider>
  )
}

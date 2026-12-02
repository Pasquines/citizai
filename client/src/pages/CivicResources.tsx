import { useEffect, useMemo, useState } from "react"
import { useLocation } from "wouter"
import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft, Library, ExternalLink, Building, Vote, Scale, Users, Search, Phone, HeartHandshake, BookOpen, Landmark, MapPin, Home, Briefcase, Trees, ChevronRight, Link2 } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"
import { resourceTools, type ResourceTab, type ResourceTool } from "./civic-resources-tools"

const resourceCategories = [
  {
    title: "Government services",
    icon: Building,
    description: "Access official federal, state, and local government portals",
    resources: [
      { name: "USA.gov", description: "Official US government services and information", url: "https://www.usa.gov", badge: "Federal" },
      { name: "Benefits.gov", description: "Find government benefits you may be eligible for", url: "https://www.benefits.gov", badge: "Federal" },
      { name: "USAGov en Español", description: "Servicios del gobierno de EE.UU. en español", url: "https://www.usa.gov/es", badge: "Federal" },
      { name: "Puerto Rico Government", description: "Official PR government portal (Estado Libre Asociado)", url: "https://www.pr.gov", badge: "Puerto Rico" },
      { name: "DC.gov", description: "Official District of Columbia government services", url: "https://dc.gov", badge: "DC" },
      { name: "MyMoney.gov", description: "Federal financial literacy resources", url: "https://www.mymoney.gov", badge: "Federal" },
    ]
  },
  {
    title: "Voting & elections",
    icon: Vote,
    description: "Everything you need to register, prepare, and vote",
    resources: [
      { name: "Vote.gov", description: "Official US voter registration and election guide", url: "https://vote.gov", badge: "Official" },
      { name: "Ballotpedia", description: "Encyclopedia of American politics and elections", url: "https://ballotpedia.org", badge: "Nonpartisan" },
      { name: "Vote Smart", description: "Research candidates and elected officials", url: "https://justfacts.votesmart.org", badge: "Nonpartisan" },
      { name: "NASS Voter Registration", description: "Find your state's voter registration portal", url: "https://www.nass.org/can-I-vote", badge: "State" },
      { name: "When To Vote", description: "Election dates for every state and territory", url: "https://whentovote.org", badge: "Dates" },
      { name: "Puerto Rico CEE", description: "Comisión Estatal de Elecciones de Puerto Rico", url: "https://consulta.ceepur.org", badge: "Puerto Rico" },
    ]
  },
  {
    title: "Legislation & courts",
    icon: Scale,
    description: "Track laws, bills, and legal resources",
    resources: [
      { name: "Congress.gov", description: "Track federal bills, laws, and congressional records", url: "https://www.congress.gov", badge: "Federal" },
      { name: "GovTrack", description: "Track bills, votes, and congressional activity", url: "https://www.govtrack.us", badge: "Tracker" },
      { name: "OpenSecrets", description: "Money in politics — campaign finance data", url: "https://www.opensecrets.org", badge: "Transparency" },
      { name: "Supreme Court", description: "Official US Supreme Court opinions and cases", url: "https://www.supremecourt.gov", badge: "Federal" },
      { name: "Regulations.gov", description: "Comment on proposed federal regulations", url: "https://www.regulations.gov", badge: "Federal" },
      { name: "Legiscan", description: "Real-time tracking of state legislation", url: "https://legiscan.com", badge: "State" },
    ]
  },
  {
    title: "Federal agencies",
    icon: Landmark,
    description: "Direct access to key federal agencies and services",
    resources: [
      { name: "IRS.gov", description: "Internal Revenue Service — taxes and refunds", url: "https://www.irs.gov", badge: "Federal" },
      { name: "SSA.gov", description: "Social Security Administration benefits", url: "https://www.ssa.gov", badge: "Federal" },
      { name: "Medicare.gov", description: "Medicare coverage and enrollment", url: "https://www.medicare.gov", badge: "Federal" },
      { name: "HUD.gov", description: "Housing and Urban Development — housing assistance", url: "https://www.hud.gov", badge: "Federal" },
      { name: "EPA.gov", description: "Environmental Protection Agency resources", url: "https://www.epa.gov", badge: "Federal" },
      { name: "FEMA.gov", description: "Disaster assistance and emergency preparedness", url: "https://www.fema.gov", badge: "Federal" },
    ]
  },
  {
    title: "Civic engagement",
    icon: HeartHandshake,
    description: "Organizations that make it easier to participate in democracy",
    resources: [
      { name: "Rock the Vote", description: "Youth voter registration and engagement", url: "https://www.rockthevote.org", badge: "Nonpartisan" },
      { name: "League of Women Voters", description: "Nonpartisan voter education and advocacy", url: "https://www.lwv.org", badge: "Nonpartisan" },
      { name: "Common Cause", description: "Democracy reform and government accountability", url: "https://www.commoncause.org", badge: "Nonpartisan" },
      { name: "ACLU", description: "American Civil Liberties Union — know your rights", url: "https://www.aclu.org", badge: "Rights" },
      { name: "NAACP", description: "Civil rights and social justice resources", url: "https://www.naacp.org", badge: "Civil Rights" },
      { name: "National Civic League", description: "Community building and civic health resources", url: "https://www.nationalcivicleague.org", badge: "Community" },
    ]
  },
  {
    title: "Local & community",
    icon: MapPin,
    description: "Tools to find and engage with your local government",
    resources: [
      { name: "Find Your Local Government", description: "USA.gov directory of local government offices", url: "https://www.usa.gov/local-governments", badge: "Directory" },
      { name: "SeeClickFix", description: "Report neighborhood issues to local government", url: "https://seeclickfix.com", badge: "Tool" },
      { name: "Nextdoor", description: "Connect with neighbors and local community", url: "https://nextdoor.com", badge: "Community" },
      { name: "NeighborhoodScout", description: "Explore neighborhood data and statistics", url: "https://www.neighborhoodscout.com", badge: "Data" },
      { name: "VolunteerMatch", description: "Find local volunteer opportunities", url: "https://www.volunteermatch.org", badge: "Volunteer" },
      { name: "Public Meetings", description: "Find public meetings in your area via MeetingPages", url: "https://www.meetingpages.com", badge: "Meetings" },
    ]
  },
  {
    title: "Civic education",
    icon: BookOpen,
    description: "Learn how government works and your rights as a citizen",
    resources: [
      { name: "iCivics", description: "Free civics education games and resources", url: "https://www.icivics.org", badge: "Education" },
      { name: "Civics101 Podcast", description: "Easy-to-understand explanations of government", url: "https://www.civics101podcast.org", badge: "Podcast" },
      { name: "Street Law", description: "Know your legal rights in plain language", url: "https://www.streetlaw.org", badge: "Legal" },
      { name: "Khan Academy — Civics", description: "Free civics and US government courses", url: "https://www.khanacademy.org/humanities/us-government-and-civics", badge: "Free" },
      { name: "National Archives", description: "Access founding documents and US history", url: "https://www.archives.gov", badge: "History" },
      { name: "Census.gov", description: "US Census Bureau — population and community data", url: "https://www.census.gov", badge: "Data" },
    ]
  },
  {
    title: "Hotlines & direct help",
    icon: Phone,
    description: "Free phone and online resources for immediate civic assistance",
    resources: [
      { name: "2-1-1", description: "Dial 211 or visit 211.org for local community services", url: "https://www.211.org", badge: "Hotline" },
      { name: "Legal Services Corporation", description: "Free legal aid for low-income Americans", url: "https://www.lsc.gov/what-legal-aid/find-legal-aid", badge: "Legal Aid" },
      { name: "Law Help", description: "Find free or low-cost legal help in your state", url: "https://www.lawhelp.org", badge: "Legal Aid" },
      { name: "Benefits Finder", description: "Government benefits eligibility screening tool", url: "https://www.benefits.gov/benefit-finder", badge: "Benefits" },
      { name: "USA.gov Contact Center", description: "Call 1-844-USA-GOV1 for government information", url: "https://www.usa.gov/contact-center", badge: "Hotline" },
    ]
  },
]

const TABS: Array<{ id: ResourceTab; en: string; es: string; icon: typeof Library }> = [
  { id: "directory", en: "Directory", es: "Directorio", icon: Link2 },
  { id: "voting", en: "Voting", es: "Votación", icon: Vote },
  { id: "government", en: "Government", es: "Gobierno", icon: Landmark },
  { id: "rights", en: "Rights & legal", es: "Derechos y ley", icon: Scale },
  { id: "housing", en: "Housing", es: "Vivienda", icon: Home },
  { id: "work", en: "Work & money", es: "Trabajo y dinero", icon: Briefcase },
  { id: "help", en: "Health & services", es: "Salud y servicios", icon: HeartHandshake },
  { id: "community", en: "Community & safety", es: "Comunidad y seguridad", icon: Trees },
  { id: "learn", en: "Learn & track", es: "Aprende y organiza", icon: BookOpen },
]

const isTab = (value: string | null): value is ResourceTab => TABS.some(tab => tab.id === value)

function readTab(): ResourceTab {
  try {
    const value = new URLSearchParams(window.location.search).get("tab")
    return isTab(value) && (value === "directory" || resourceTools.some(t => t.tab === value)) ? value : "directory"
  } catch {
    return "directory"
  }
}

export default function CivicResources() {
  const [, setLocation] = useLocation()
  const [searchQuery, setSearchQuery] = useState("")
  const [tab, setTab] = useState<ResourceTab>(readTab)
  // ?tool=<id> opens a tool directly, e.g. from the report-issue dialog.
  const [openTool, setOpenTool] = useState<ResourceTool | null>(() => {
    try {
      const id = new URLSearchParams(window.location.search).get("tool")
      return resourceTools.find(t => t.id === id) ?? null
    } catch {
      return null
    }
  })

  const { user: clerkUser, isLoaded: authLoaded } = useUser()
  const authUser = clerkUser ? { id: clerkUser.externalId ?? clerkUser.id } : null
  const { data: userProfile, isLoading: profileLoading } = useQuery<any>({
    queryKey: ["/api/user/preferences", authUser?.id],
    enabled: !!authUser?.id,
  })
  const ui = useInterfaceCopy(userProfile?.language)
  const userLocation = typeof userProfile?.location === "string" ? userProfile.location.trim() : ""
  const locationLoading = !authLoaded || profileLoading

  // Keep the open tab in the address so it can be shared and survives reloads.
  useEffect(() => {
    const url = new URL(window.location.href)
    if (tab === "directory") url.searchParams.delete("tab")
    else url.searchParams.set("tab", tab)
    if (openTool) url.searchParams.set("tool", openTool.id)
    else url.searchParams.delete("tool")
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`)
  }, [tab, openTool])

  const query = searchQuery.trim().toLowerCase()
  const toolsByTab = useMemo(() => {
    const grouped = new Map<ResourceTab, ResourceTool[]>()
    for (const tool of [...resourceTools].sort((a, b) => a.title.localeCompare(b.title))) {
      grouped.set(tool.tab, [...(grouped.get(tool.tab) ?? []), tool])
    }
    return grouped
  }, [])
  const visibleTabs = TABS.filter(t => t.id === "directory" || (toolsByTab.get(t.id)?.length ?? 0) > 0)
  const matchingTools = query ? resourceTools.filter(tool => tool.title.toLowerCase().includes(query)) : []
  const matchingLinks = query
    ? resourceCategories.flatMap(cat => cat.resources
        .filter(r => r.name.toLowerCase().includes(query) || r.description.toLowerCase().includes(query) || cat.title.toLowerCase().includes(query))
        .map(r => ({ ...r, category: cat.title })))
    : []

  const toolTile = (tool: ResourceTool) => (
    <li key={tool.id}>
      <button
        type="button"
        onClick={() => setOpenTool(tool)}
        className="group flex h-full w-full items-center justify-between gap-3 rounded-md border bg-card px-3 py-2.5 text-left text-sm transition-colors hover:border-[#0A3161]/40 hover:bg-[#0A3161]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid={`resource-tool-${tool.id}`}
      >
        <span className="min-w-0">
          <span className="block font-medium leading-snug">{tool.title}</span>
          {tool.needsLocation && (
            <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {userLocation ? userLocation : ui("Uses your location", "Usa tu ubicación")}
            </span>
          )}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </button>
    </li>
  )

  const linkRow = (resource: { name: string; description: string; url: string; badge: string }) => (
    <li key={resource.url}>
      <a
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex h-full items-start justify-between gap-3 rounded-md px-2 py-2 hover:bg-[#0A3161]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid={`resource-link-${resource.name.replace(/\s/g, "-").toLowerCase()}`}
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="citizai-wipe-link text-sm font-medium">{resource.name}</span>
            <Badge variant="outline" className="text-[11px] font-normal">{resource.badge}</Badge>
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{resource.description}</span>
        </span>
        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-label={ui("opens in a new tab", "se abre en una pestaña nueva")} />
      </a>
    </li>
  )

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card px-3 sm:px-6 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <Button variant="ghost" size="icon" aria-label={ui("Back", "Volver")} onClick={() => setLocation("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Library className="h-5 w-5 text-[#0A3161]" />
            <h1 className="text-xl font-semibold">{ui("Civic resources", "Recursos cívicos")}</h1>
          </div>
          <div className="relative ml-auto w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label={ui("Search resources and tools", "Buscar recursos y herramientas")}
              placeholder={ui(`Search ${resourceTools.length} tools and links…`, `Buscar entre ${resourceTools.length} herramientas y enlaces…`)}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-resources-search"
            />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
        {query ? (
          <section aria-live="polite" className="space-y-6">
            <p className="text-sm text-muted-foreground">
              {ui(`${matchingTools.length + matchingLinks.length} results for "${searchQuery}"`, `${matchingTools.length + matchingLinks.length} resultados para «${searchQuery}»`)}
            </p>
            {matchingTools.length > 0 && (
              <div>
                <h2 className="mb-2 text-sm font-semibold">{ui("Tools", "Herramientas")}</h2>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{matchingTools.map(toolTile)}</ul>
              </div>
            )}
            {matchingLinks.length > 0 && (
              <div>
                <h2 className="mb-2 text-sm font-semibold">{ui("Links", "Enlaces")}</h2>
                <ul className="grid gap-x-4 sm:grid-cols-2">{matchingLinks.map(linkRow)}</ul>
              </div>
            )}
            {matchingTools.length + matchingLinks.length === 0 && (
              <div className="py-12 text-center text-muted-foreground">
                <Library className="mx-auto mb-2 h-8 w-8 opacity-40" />
                <p>{ui(`Nothing matches "${searchQuery}".`, `Nada coincide con «${searchQuery}».`)}</p>
              </div>
            )}
          </section>
        ) : (
          <Tabs value={tab} onValueChange={(value) => setTab(value as ResourceTab)} orientation="vertical" className="grid gap-4 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-8">
            <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto bg-transparent p-0 lg:sticky lg:top-24 lg:flex-col lg:items-stretch lg:self-start">
              {visibleTabs.map(({ id, en, es, icon: Icon }) => {
                const count = id === "directory" ? resourceCategories.reduce((n, c) => n + c.resources.length, 0) : (toolsByTab.get(id)?.length ?? 0)
                return (
                  <TabsTrigger
                    key={id}
                    value={id}
                    className="shrink-0 justify-start gap-2 rounded-md border border-transparent px-3 py-2 text-sm data-[state=active]:border-[#0A3161]/20 data-[state=active]:bg-[#0A3161] data-[state=active]:text-white data-[state=active]:shadow-none lg:w-full"
                    data-testid={`tab-resources-${id}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{ui(en, es)}</span>
                    <span className="ml-auto pl-2 text-xs tabular-nums opacity-70">{count}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>

            <TabsContent value="directory" className="mt-0 space-y-6">
              <p className="text-sm text-muted-foreground">
                {ui("Official and trusted sites, grouped by topic. Links open in a new tab.", "Sitios oficiales y confiables, agrupados por tema. Los enlaces se abren en una pestaña nueva.")}
              </p>
              <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
                {resourceCategories.map(category => (
                  <section key={category.title} aria-labelledby={`links-${category.title}`}>
                    <h2 id={`links-${category.title}`} className="mb-1 flex items-center gap-2 border-b pb-1.5 text-sm font-semibold">
                      <category.icon className="h-4 w-4 text-[#0A3161]" aria-hidden="true" />
                      {category.title}
                    </h2>
                    <ul>{category.resources.map(linkRow)}</ul>
                  </section>
                ))}
              </div>
              <div>
                <h2 className="mb-2 text-sm font-semibold">{ui("Directories and lookups", "Directorios y consultas")}</h2>
                <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{(toolsByTab.get("directory") ?? []).map(toolTile)}</ul>
              </div>
            </TabsContent>

            {visibleTabs.filter(t => t.id !== "directory").map(({ id, en, es }) => (
              <TabsContent key={id} value={id} className="mt-0 space-y-3">
                <h2 className="text-base font-semibold">{ui(en, es)}</h2>
                {!locationLoading && !userLocation && (toolsByTab.get(id) ?? []).some(t => t.needsLocation) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2 text-sm">
                    <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#0A3161]" aria-hidden="true" />{ui("Add your location in Settings to use local tools.", "Añade tu ubicación en Configuración para usar las herramientas locales.")}</span>
                    <Button size="sm" variant="outline" onClick={() => setLocation("/?settings=1")}>{ui("Open Settings", "Abrir Configuración")}</Button>
                  </div>
                )}
                <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{(toolsByTab.get(id) ?? []).map(toolTile)}</ul>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </main>

      <Dialog open={!!openTool} onOpenChange={(open) => { if (!open) setOpenTool(null) }}>
        <DialogContent closeLabel={ui("Close", "Cerrar")} className="max-h-[88vh] max-w-3xl overflow-y-auto pt-12">
          {/* The tool's own card carries the visible heading. */}
          <DialogHeader className="sr-only">
            <DialogTitle>{openTool?.title}</DialogTitle>
          </DialogHeader>
          {openTool && (openTool.needsLocation && !userLocation ? (
            <div className="space-y-3 text-sm">
              <p>{ui("This tool uses your location. Add it in Settings first.", "Esta herramienta usa tu ubicación. Añádela primero en Configuración.")}</p>
              <Button size="sm" onClick={() => setLocation("/?settings=1")}>{ui("Open Settings", "Abrir Configuración")}</Button>
            </div>
          ) : (
            <openTool.Component location={userLocation} language={userProfile?.language} />
          ))}
        </DialogContent>
      </Dialog>
    </div>
  )
}

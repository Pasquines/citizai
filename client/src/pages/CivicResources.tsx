import { useEffect, useMemo, useState } from "react"
import { useLocation } from "wouter"
import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowLeft, Library, ExternalLink, Building, Vote, Scale, Search, Phone, HeartHandshake, BookOpen, Landmark, MapPin, Home, Briefcase, Trees, ChevronRight, Link2 } from "lucide-react"
import { useInterfaceCopy } from "@/lib/interface-language"
import { resourceTools, type ResourceTab, type ResourceTool } from "./civic-resources-tools"

// Every link was opened and checked on Dec. 2, 2026. Descriptions repeat what each
// site says about itself. "Independent" means not run by a government.
const resourceCategories = [
  {
    title: "Your government",
    icon: MapPin,
    description: "Territory, DC, Maryland and Virginia portals and election offices",
    resources: [
      { name: "PR.gov", description: "Gobierno de Puerto Rico", url: "https://www.pr.gov", badge: "Puerto Rico" },
      { name: "Comisión Estatal de Elecciones", description: "Puerto Rico's election commission", url: "https://ceepur.org", badge: "Puerto Rico" },
      { name: "VI.gov", description: "Government of the US Virgin Islands", url: "https://www.vi.gov", badge: "USVI" },
      { name: "VIVOTE", description: "Election System of the Virgin Islands", url: "https://vivote.gov", badge: "USVI" },
      { name: "Guam.gov", description: "Official portal for the island of Guam", url: "https://www.guam.gov", badge: "Guam" },
      { name: "Office of the CNMI Governor", description: "Office of the CNMI Governor and Lt. Governor", url: "https://governor.cnmi.gov", badge: "CNMI" },
      { name: "Commonwealth Election Commission", description: "Northern Mariana Islands elections", url: "https://www.votecnmi.gov.mp", badge: "CNMI" },
      { name: "AmericanSamoa.gov", description: "American Samoa government", url: "https://www.americansamoa.gov", badge: "American Samoa" },
      { name: "DC.gov", description: "District of Columbia government", url: "https://dc.gov", badge: "DC" },
      { name: "DC Board of Elections", description: "District of Columbia elections", url: "https://www.dcboe.org", badge: "DC" },
      { name: "Maryland.gov", description: "State of Maryland", url: "https://www.maryland.gov", badge: "Maryland" },
      { name: "Maryland State Board of Elections", description: "Maryland elections", url: "https://elections.maryland.gov", badge: "Maryland" },
      { name: "Virginia.gov", description: "Commonwealth of Virginia", url: "https://www.virginia.gov", badge: "Virginia" },
      { name: "Virginia Department of Elections", description: "Virginia elections", url: "https://www.elections.virginia.gov", badge: "Virginia" },
    ]
  },
  {
    title: "Government services",
    icon: Building,
    description: "Federal services and how to reach them",
    resources: [
      { name: "USA.gov", description: "Making government services easier to find", url: "https://www.usa.gov", badge: "Federal" },
      { name: "Benefit finder", description: "Find government benefits and financial help (USAGov)", url: "https://www.usa.gov/benefit-finder", badge: "Federal" },
      { name: "USAGov Contact Center", description: "Call 1-844-USAGOV1 (1-844-872-4681)", url: "https://www.usa.gov/contact-center", badge: "Federal" },
      { name: "Local governments", description: "USAGov's guide to local governments", url: "https://www.usa.gov/local-governments", badge: "Federal" },
    ]
  },
  {
    title: "Voting & elections",
    icon: Vote,
    description: "Registering, voting and researching what's on the ballot",
    resources: [
      { name: "Vote.gov", description: "Register to vote in your state", url: "https://vote.gov", badge: "Federal" },
      { name: "Can I Vote", description: "From the National Association of Secretaries of State", url: "https://www.nass.org/can-I-vote", badge: "Independent" },
      { name: "Ballotpedia", description: "Encyclopedia of American politics", url: "https://ballotpedia.org", badge: "Independent" },
      { name: "Vote Smart", description: "Facts For All", url: "https://justfacts.votesmart.org", badge: "Independent" },
      { name: "Rock the Vote", description: "Register to vote and find election info", url: "https://www.rockthevote.org", badge: "Independent" },
      { name: "League of Women Voters", description: "Voter information and education", url: "https://www.lwv.org", badge: "Independent" },
    ]
  },
  {
    title: "Laws, courts & money",
    icon: Scale,
    description: "Bills, regulations, court opinions and campaign finance",
    resources: [
      { name: "Congress.gov", description: "Federal bills and laws, from the Library of Congress", url: "https://www.congress.gov", badge: "Federal" },
      { name: "Regulations.gov", description: "Comment on proposed federal regulations", url: "https://www.regulations.gov", badge: "Federal" },
      { name: "Supreme Court", description: "Supreme Court of the United States", url: "https://www.supremecourt.gov", badge: "Federal" },
      { name: "GovTrack", description: "Tracking the US Congress and the White House", url: "https://www.govtrack.us", badge: "Independent" },
      { name: "LegiScan", description: "National legislative tracking", url: "https://legiscan.com", badge: "Independent" },
      { name: "OpenSecrets", description: "Money in politics", url: "https://www.opensecrets.org", badge: "Independent" },
    ]
  },
  {
    title: "Federal agencies",
    icon: Landmark,
    description: "Agencies people deal with most",
    resources: [
      { name: "IRS", description: "Internal Revenue Service", url: "https://www.irs.gov", badge: "Federal" },
      { name: "Social Security", description: "Social Security Administration", url: "https://www.ssa.gov", badge: "Federal" },
      { name: "Medicare.gov", description: "Medicare", url: "https://www.medicare.gov", badge: "Federal" },
      { name: "HUD", description: "Department of Housing and Urban Development", url: "https://www.hud.gov", badge: "Federal" },
      { name: "EPA", description: "Environmental Protection Agency", url: "https://www.epa.gov", badge: "Federal" },
      { name: "FEMA", description: "Federal Emergency Management Agency", url: "https://www.fema.gov", badge: "Federal" },
    ]
  },
  {
    title: "Help & volunteering",
    icon: Phone,
    description: "Community services, free legal help and ways to pitch in",
    resources: [
      { name: "211", description: "Call 211 for essential community services (United Way)", url: "https://www.211.org", badge: "Independent" },
      { name: "Legal Services Corporation", description: "I need legal help", url: "https://www.lsc.gov/about-lsc/what-legal-aid/i-need-legal-help", badge: "Federal" },
      { name: "LawHelp.org", description: "Free legal help from nonprofit legal aid providers in your state", url: "https://www.lawhelp.org", badge: "Independent" },
      { name: "Idealist", description: "Volunteering, nonprofit jobs and community", url: "https://www.idealist.org", badge: "Independent" },
    ]
  },
  {
    title: "Civic education",
    icon: BookOpen,
    description: "How government works",
    resources: [
      { name: "iCivics", description: "Civic education", url: "https://www.icivics.org", badge: "Independent" },
      { name: "Civics 101", description: "A podcast", url: "https://www.civics101podcast.org", badge: "Independent" },
      { name: "Khan Academy", description: "US government and civics", url: "https://www.khanacademy.org/humanities/us-government-and-civics", badge: "Independent" },
      { name: "Street Law", description: "Legal and civic education", url: "https://streetlaw.org", badge: "Independent" },
      { name: "National Civic League", description: "Civic engagement", url: "https://www.nationalcivicleague.org", badge: "Independent" },
      { name: "National Archives", description: "National Archives", url: "https://www.archives.gov", badge: "Federal" },
      { name: "Census.gov", description: "US Census Bureau", url: "https://www.census.gov", badge: "Federal" },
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
                {ui("Government and independent sites, checked Dec. 2, 2026. Links open in a new tab.", "Sitios gubernamentales e independientes, verificados el 2 de diciembre de 2026. Los enlaces se abren en una pestaña nueva.")}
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
              {(toolsByTab.get("directory")?.length ?? 0) > 0 && (
                <div>
                  <h2 className="mb-2 text-sm font-semibold">{ui("Directories and lookups", "Directorios y consultas")}</h2>
                  <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{(toolsByTab.get("directory") ?? []).map(toolTile)}</ul>
                </div>
              )}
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

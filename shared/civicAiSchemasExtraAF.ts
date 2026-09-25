import { z } from "zod";

/*
 * The A–F tools deliberately live in a separate table.  These are the fields
 * consumed by their components (rather than a permissive “AI response”
 * schema); additional explanatory fields from a model are allowed.
 */
const s = z.string();
const link = s.optional();
const item = z.object({ name: s, description: s }).passthrough();
const info = z.object({
  topic: s, type: s, description: s, stateRule: s, action: s, url: link, phone: link,
}).passthrough();
const resource = z.object({ name: s, description: s, url: link, phone: link }).passthrough();
const schemas: Record<string, z.ZodTypeAny> = {};

const infoRoutes = [
  "age-discrimination", "airline-rights", "anti-slapp", "apprenticeships",
  "arbitration", "bail-system", "ballot-initiative", "border-rights",
  "campaign-finance", "copyright-basics", "credit-report", "crypto-rights",
  "cybersecurity", "data-privacy", "deaf-rights", "death-records",
  "debt-collection", "deed-restrictions", "dmv-rights", "eminent-domain",
  "farmworker-rights", "firearm-rights", "first-amendment",
].forEach(route => { schemas[`/api/civic/${route}`] = z.object({ info: z.array(info) }).passthrough(); });

schemas["/api/civic/animal-services"] = z.object({
  services: z.array(z.object({
    name: s, type: s, description: s, address: link, hours: link, phone: link,
    url: link, free: z.boolean().optional(),
  }).passthrough()),
}).passthrough();
schemas["/api/civic/adult-education"] = z.object({
  programs: z.array(item.extend({ type: s, eligibility: s, cost: s, format: s, url: link })),
}).passthrough();
schemas["/api/civic/auto-repair"] = z.object({
  info: z.array(info),
}).passthrough();
schemas["/api/civic/bail-process"] = z.object({
  resources: z.array(resource.extend({ type: s, eligibility: s, cost: s })),
}).passthrough();
schemas["/api/civic/bankruptcy"] = z.object({
  chapters: z.array(z.object({
    chapter: s, nickname: s, description: s, whoItHelps: s, fillingFee: s,
    timeframe: s, whatItDoes: s, pros: z.array(s), cons: z.array(s),
  }).passthrough()),
  resources: z.array(resource.extend({ cost: s })),
}).passthrough();
schemas["/api/civic/vital-records"] = z.object({ records: z.array(resource) }).passthrough();
schemas["/api/civic/boards-commissions"] = z.object({
  boards: z.array(item.extend({ purpose: s, meetingSchedule: s, howToJoin: s, url: link })),
}).passthrough();
schemas["/api/civic/broadband-access"] = z.object({
  programs: z.array(resource.extend({ eligibility: s, benefit: s, applicationUrl: link })),
}).passthrough();
schemas["/api/civic/business-license"] = z.object({
  licenses: z.array(item.extend({ type: s, requiredFor: s, cost: s, url: link })),
  steps: z.array(z.object({ step: z.number(), title: s, description: s }).passthrough()),
}).passthrough();
schemas["/api/civic/career-training"] = z.object({
  programs: z.array(resource.extend({ provider: s, cost: s, duration: s, eligibility: s, url: link })),
}).passthrough();
schemas["/api/civic/caregiver"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/child-support"] = z.object({
  keyFacts: z.array(z.object({ fact: s, detail: s })),
  portalUrl: s,
  services: z.array(resource.extend({ type: s, eligibility: s, howToAccess: s })),
}).passthrough();
schemas["/api/civic/childcare"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/child-support"] = schemas["/api/civic/child-support"];
schemas["/api/civic/citizen-journalism"] = z.object({
  tools: z.array(resource.extend({ bestFor: s, cost: s })),
}).passthrough();
schemas["/api/civic/civil-rights"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/climate-action"] = z.object({
  initiatives: z.array(resource),
}).passthrough();
schemas["/api/civic/climate-resilience"] = z.object({
  risks: z.array(z.object({ name: s, description: s, likelihood: s, preparedness: s }).passthrough()),
  resources: z.array(resource),
}).passthrough();
schemas["/api/civic/code-enforcement"] = z.object({
  violations: z.array(z.object({ type: s, description: s, howToReport: s, agency: s, url: link }).passthrough()),
}).passthrough();
schemas["/api/civic/college-rights"] = z.object({
  org: resource,
  rights: z.array(info),
}).passthrough();
schemas["/api/civic/community-development"] = z.object({ projects: z.array(resource) }).passthrough();
schemas["/api/civic/community-events"] = z.object({
  events: z.array(z.object({
    name: s, type: s, description: s, date: s, time: link, location: s,
    organizer: s, cost: s, url: link,
  }).passthrough()),
}).passthrough();
schemas["/api/civic/community-garden"] = z.object({ resources: z.array(resource), tip: s }).passthrough();
schemas["/api/civic/community-health"] = z.object({ programs: z.array(resource) }).passthrough();
schemas["/api/civic/community-resources"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/community-orgs"] = z.object({ orgs: z.array(resource) }).passthrough();
schemas["/api/civic/consumer-debt"] = z.object({
  rights: z.array(info), statutes: z.array(item), resources: z.array(resource),
}).passthrough();
schemas["/api/civic/consumer-protection"] = z.object({
  agencies: z.array(resource), rights: z.array(info), scamAlerts: z.array(item),
}).passthrough();
schemas["/api/civic/contact-info"] = z.object({
  contacts: z.array(resource.extend({ department: s, address: link })),
}).passthrough();
schemas["/api/civic/contractor-lookup"] = z.object({
  verificationSteps: z.array(s), redFlags: z.array(s), contractTips: z.array(s),
}).passthrough();
schemas["/api/civic/council-meetings"] = z.object({
  meetings: z.array(item.extend({ date: s, time: s, location: s, agendaUrl: link })),
}).passthrough();
schemas["/api/civic/courts-guide"] = z.object({
  courts: z.array(item.extend({ address: s, phone: link, hours: link, url: link })),
  resources: z.array(resource),
}).passthrough();
schemas["/api/civic/credit-rights"] = z.object({ rights: z.array(info) }).passthrough();
schemas["/api/civic/crime-prevention"] = z.object({
  localTips: z.array(s), programs: z.array(resource),
  reportingGuide: z.array(z.object({ situation: s, contact: s, number: s })),
  nonEmergencyLine: s, onlineTipLine: s, policeDistrict: s,
}).passthrough();
schemas["/api/civic/crime-report"] = z.object({
  methods: z.array(item), policeNonEmergency: s, victimResources: z.array(resource),
}).passthrough();
schemas["/api/civic/crime-stats"] = z.object({
  safetyRating: s, source: s, year: z.union([s, z.number()]), stats: z.array(item),
}).passthrough();
schemas["/api/civic/criminal-record"] = z.object({
  options: z.array(item), rights: z.array(info),
}).passthrough();
schemas["/api/civic/crisis-lines"] = z.object({
  lines: z.array(resource.extend({ number: s, availability: s, crisisType: s })),
}).passthrough();
schemas["/api/civic/custody"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/data-privacy"] = z.object({ rights: z.array(info) }).passthrough();
schemas["/api/civic/digital-access"] = z.object({
  programs: z.array(resource), speedTest: resource,
}).passthrough();
schemas["/api/civic/digital-literacy"] = z.object({ programs: z.array(resource) }).passthrough();
schemas["/api/civic/disability-employment"] = z.object({
  rights: z.array(info), resources: z.array(resource),
}).passthrough();
schemas["/api/civic/disability-services"] = z.object({ services: z.array(resource) }).passthrough();
schemas["/api/civic/domestic-violence"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/elder-care"] = z.object({ programs: z.array(resource) }).passthrough();
schemas["/api/civic/earthquake-prep"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/elections"] = z.object({ elections: z.array(item.extend({ date: s, type: s, offices: z.array(s) })) }).passthrough();
schemas["/api/civic/election-history"] = z.object({ results: z.array(item.extend({ year: z.number(), winner: s })) }).passthrough();
schemas["/api/civic/environmental-justice"] = z.object({
  issues: z.array(z.object({ name: s, type: s, description: s, affectedAreas: z.array(s), severity: s, howToReport: s, reportUrl: link, agencyPhone: link, monitoringUrl: link })),
  resources: z.array(resource),
}).passthrough();
schemas["/api/civic/environment"] = z.object({
  airQualityInfo: s, waterQualityInfo: s, climateRisks: z.array(s),
  greenPrograms: z.array(resource), aqiMonitorUrl: link,
  reportPollutionPhone: link, reportPollutionUrl: link, waterReportUrl: link,
}).passthrough();
schemas["/api/civic/expungement"] = z.object({ info: z.array(info), resources: z.array(resource) }).passthrough();
schemas["/api/civic/fafsa-aid"] = z.object({
  programs: z.array(resource), steps: z.array(z.object({ step: z.number(), title: s, description: s }).passthrough()), freeHelpUrl: s,
}).passthrough();
schemas["/api/civic/family-leave"] = z.object({ programs: z.array(resource) }).passthrough();
schemas["/api/civic/financial-literacy"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/fire-safety"] = z.object({
  escapeRouteUrl: link, tips: z.array(z.object({ category: s, tips: z.array(s) }).passthrough()), resources: z.array(resource),
}).passthrough();
schemas["/api/civic/flashcards"] = z.object({
  cards: z.array(z.object({ question: s, answer: s, category: link }).passthrough()),
}).passthrough();
schemas["/api/civic/flood-info"] = z.object({
  floodMapUrl: link, zones: z.array(item), resources: z.array(resource),
}).passthrough();
schemas["/api/civic/food-assistance"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/food-security"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/foreclosure-prevention"] = z.object({ resources: z.array(resource) }).passthrough();
schemas["/api/civic/foster-care"] = z.object({
  keyFacts: z.array(z.object({ fact: s, detail: s })), services: z.array(resource),
}).passthrough();
schemas["/api/civic/freelancer-rights"] = z.object({ rights: z.array(info) }).passthrough();
schemas["/api/civic/energy-assistance"] = z.object({ programs: z.array(resource) }).passthrough();
schemas["/api/civic/disaster-prep"] = z.object({
  localRisks: z.array(z.object({ risk: s, level: s, note: s })),
  kitItems: z.array(s),
  emergencyContacts: z.array(z.object({ name: s, number: s })),
}).passthrough();
schemas["/api/civic/democracy-score"] = z.object({
  metrics: z.array(z.object({ metric: s, score: z.number(), benchmark: s, grade: s }).passthrough()),
}).passthrough();
schemas["/api/civic/compare-candidates"] = z.object({
  race: s,
  a: z.object({ name: s, party: s, position: s, background: s, keyPositions: z.array(z.object({ issue: s, stance: s })), website: link }).passthrough(),
  b: z.object({ name: s, party: s, position: s, background: s, keyPositions: z.array(z.object({ issue: s, stance: s })), website: link }).passthrough(),
}).passthrough();
schemas["/api/civic/budget"] = z.object({
  totalBudget: s,
  lines: z.array(z.object({ department: s, amount: s, percentOfTotal: z.number(), trend: s }).passthrough()),
}).passthrough();
schemas["/api/civic/budget-snapshot"] = z.object({
  categories: z.array(z.object({ category: s, amount: s, pctOfTotal: s }).passthrough()),
}).passthrough();
schemas["/api/civic/budget-breakdown"] = z.object({
  lines: z.array(z.object({ category: s, amount: s, percentOfTotal: z.number() }).passthrough()),
  totalBudget: s, fiscalYear: s,
}).passthrough();
schemas["/api/civic/local-amenities"] = z.object({
  amenities: z.array(resource.extend({ type: s, address: link, distance: link })),
}).passthrough();

export const civicAiSchemasExtraAF: Record<string, z.ZodTypeAny> = schemas;
import { AI_CIVIC_TTL_MS, AI_CURRENT_TTL_MS, contentHash, type AiCacheSpec } from "./shared-ai-cache";

// Audited handlers whose prompts depend only on location/language, never the
// user, their history, interests, drafts or situation. New routes are opt-in.
export const GENERIC_CIVIC_TOPICS = new Set(`
district-info vote-by-mail local-resources contact-info volunteer youth-programs senior-transportation neighborhood-improvement environment community-events small-business grants
jobs health-clinics housing crisis-lines recycling transit schools animal-services voting-guide infrastructure contractor-lookup neighborhood-watch
budget permits library tax-help accessibility parks food-assistance energy-assistance childcare veteran-benefits disaster-prep legal-aid
elections local-business senior-services immigrant-resources rent-control crime-stats water-quality propositions government-jobs polls transportation health-services
public-meetings safety-alerts school-board housing-policy local-politics budget-breakdown upcoming-deadlines democracy-score local-amenities voter-guide budget-snapshot election-history
local-stats rep-contacts food-security climate-action homeless-resources citizen-journalism eminent-domain probate-estate death-records tax-appeal sports-betting travel-rights
auto-repair workplace-privacy trade-law deaf-rights age-discrimination patent-rights student-debt copyright-basics religious-liberty hazardous-waste pension-rights farmworker-rights
service-animals press-rights zero-waste short-term-rental mobile-home housing-coop debt-collection rideshare anti-slapp social-media-rights medical-debt parent-rights
credit-report bail-system worker-cooperatives traffic-violations real-estate-scams deed-restrictions tenant-organizing kinship-care airline-rights government-contracts hospital-billing tolls
grandparents-rights restorative-justice crypto-rights lemon-law smoking-ordinances arbitration pest-control prisoner-rights selective-service public-comments cybersecurity intern-rights
housing-discrimination gun-violence-prevention dmv-rights lobbying-ethics nonprofit-rights hoa-rights vaccine-policy surveillance-rights petition-rights border-rights payday-loans solar-energy
muni-bonds wildlife-conservation hunting-fishing firearm-rights apprenticeships mediation-adr bike-rights animal-rights gov-audit-rights whistleblower urban-planning pro-se-litigation
food-bank-finder record-sealing hurricane-prep earthquake-prep lgbtq-rights credit-rights campaign-finance lead-exposure wildfire-prep term-limits college-rights data-privacy
ballot-initiative gerrymandering bail-process parole-probation security-deposit first-amendment foreclosure-prevention military-scra open-meeting-law minimum-wage union-rights freelancer-rights
medicare-help scam-prevention workplace-safety hate-crime police-accountability code-enforcement pedestrian-rights criminal-justice-reform public-defender adoption custody zoning
bicycle-rights special-ed nonprofit occupational-license open-records caregiver refugee unhoused trafficking community-garden indigenous privacy
mortgage public-health student-loan bankruptcy heat-relief wage-theft naturalization rural-aid business-license civic-tech prison-visitation mental-health-court
disaster-relief housing-voucher unemployment-insurance prescription-drugs criminal-record transit-access senior-housing digital-access gig-worker-rights consumer-debt public-safety courts-guide
disability-employment identity-theft advance-directive benefit-appeals language-access gov-transparency juvenile-justice pollution-report immigration-court price-transparency food-inspection reentry-services
fafsa-aid tax-prep-help climate-resilience foster-care workers-comp family-leave medicaid-enrollment gun-safety senior-benefits water-quality-report social-security landlord-tenant
naloxone housing-search adult-education child-support public-library vital-records broadband-access expungement road-repair jury-duty flood-info immigrant-services
small-biz-support mental-health parking-guide job-training consumer-protection noise-ordinance elder-care crime-report digital-literacy environmental-justice housing-inspection fire-safety
community-health eviction-protection tax-prep-resources veteran-services youth-activities waste-recycling pet-licensing domestic-violence arts-directory language-services accessibility-map open-meetings
neighborhood-grants civil-rights library-resources transportation-guide sba-resources senior-services-hub school-resources substance-abuse community-development immigration-resources boards-commissions public-comment
nonprofit-directory water-utility voter-registration-guide local-legislation rent-assistance parks-finder social-benefits phone-directory air-quality mutual-aid government-job-boards financial-literacy
parenting-resources health-insurance language-programs crime-prevention budget-simulator green-initiatives flashcards housing-market small-claims open-data community-resources tax-credits
public-records disability-services local-elections neighborhood-profile tenant-rights career-training access-to-justice permit-guide council-meetings property-tax utilities
civics-quiz
`.trim().split(/\s+/));

const CURRENT_TOPICS = new Set(`
elections polls propositions public-meetings safety-alerts local-politics upcoming-deadlines
local-elections council-meetings open-meetings public-comment public-comments local-legislation
boards-commissions housing-market air-quality water-quality-report
`.trim().split(/\s+/));

export function sharedRequestSpec(
  path: string, body: Record<string, unknown>, valid: AiCacheSpec["valid"],
): AiCacheSpec | undefined {
  const topic = path.replace(/^\/api\/civic\//, "");
  const language = typeof body.language === "string" ? body.language : "en";
  if (body.location !== undefined && typeof body.location !== "string") return undefined;
  // Missing input must not collide with a successful national "US" answer
  // and thereby bypass the original handler's location-required validation.
  const jurisdiction = typeof body.location === "string" ? body.location.trim().toLowerCase() : "__absent__";
  let inputs: unknown;
  let ttlMs: number | null = AI_CIVIC_TTL_MS;
  if (path.startsWith("/api/civic/") && GENERIC_CIVIC_TOPICS.has(topic)) {
    inputs = [jurisdiction, language];
    if (CURRENT_TOPICS.has(topic)) ttlMs = AI_CURRENT_TTL_MS;
  } else if (path === "/api/civic/fact-check" && typeof body.claim === "string") {
    inputs = body.claim;
  } else if (path === "/api/civic/policy-explain" && typeof body.term === "string") {
    inputs = body.term;
  } else if (path === "/api/civic/legislator-search" && typeof body.query === "string") {
    inputs = body.query;
    ttlMs = AI_CURRENT_TTL_MS;
  } else if (path === "/api/bills/search" && typeof body.query === "string") {
    inputs = [body.query, body.state ?? ""];
    ttlMs = AI_CURRENT_TTL_MS;
  } else if (path === "/api/elections/upcoming") {
    inputs = [jurisdiction, language];
    ttlMs = AI_CURRENT_TTL_MS;
  } else {
    return undefined; // Especially personal impact, chat, advice and drafts.
  }
  return { scope: "civic", entityKey: path, contentHash: contentHash(inputs), language, ttlMs, valid };
}

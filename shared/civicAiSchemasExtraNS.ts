import { z } from "zod";

/*
 * The routes in this file are deliberately kept separate from the alphabetic
 * schema modules.  These are response contracts (rather than TypeScript
 * descriptions): collections rendered by the civic cards are required, while
 * supplementary prose and links are allowed to be absent when a provider has
 * no local answer.
 */
const s = z.string();
const link = s.nullish();
const infoItem = z.object({
  topic: s, type: s, description: s, stateRule: s.optional(), action: s,
  url: link, phone: link,
}).passthrough();
const info = z.object({ info: z.array(infoItem) }).passthrough();
const named = z.object({ name: s, description: s.optional(), url: link, phone: link }).passthrough();
const list = (field: string, item: z.ZodTypeAny) =>
  z.object({ [field]: z.array(item) }).passthrough();

const schemas: Record<string, z.ZodTypeAny> = {
  "/api/civic/naturalization": z.object({
    steps: z.array(z.object({ step: z.number(), title: s, description: s }).passthrough()),
    resources: z.array(named), processingTime: s,
  }).passthrough(),
  "/api/civic/neighborhood-grants": z.object({
    grants: z.array(z.object({ name: s, description: s, eligibility: s,
      amount: s, requirements: z.array(s), applicationUrl: link, deadline: link }).passthrough()),
  }).passthrough(),
  "/api/civic/neighborhood-watch": list("programs", z.object({
    name: s, type: s, description: s, howToJoin: s, contact: link, url: link,
  }).passthrough()),
  "/api/civic/news-digest": z.object({ stories: z.array(z.object({
    headline: s, summary: s, source: s, category: s, importance: z.enum(["high", "medium", "low"]),
  }).passthrough()) }).passthrough(),
  "/api/civic/noise-ordinance": z.object({
    rules: z.array(z.object({ category: s, description: s, quietHours: s.optional(),
      violation: s.optional(), fine: s.optional() }).passthrough()),
    exceptions: z.array(s), complaintOptions: z.array(z.object({ method: s, details: s, url: link }).passthrough()),
  }).passthrough(),
  "/api/civic/nonprofit-directory": z.object({
    nonprofits: z.array(named.extend({ mission: s, focus: s,
      volunteerOpportunities: z.array(s) })),
  }).passthrough(),
  "/api/civic/nonprofit-rights": info,
  "/api/civic/nonprofit": z.object({
    steps: z.array(z.object({ step: z.number(), title: s, description: s }).passthrough()),
    resources: z.array(named),
  }).passthrough(),
  "/api/civic/occupational-license": z.object({
    licenses: z.array(z.object({ name: s, description: s, issuingAgency: s,
      requirements: z.array(s), applicationUrl: link, fee: s.optional(), renewal: s.optional() }).passthrough()),
  }).passthrough(),
  "/api/civic/open-data": z.object({
    portals: z.array(z.object({ name: s, organization: s, type: s, description: s, url: link,
      popularDatasets: z.array(s), formats: z.array(s), apiAvailable: z.boolean(),
      updateFrequency: s }).passthrough()),
  }).passthrough(),
  "/api/civic/open-meeting-law": z.object({
    rights: z.array(z.object({ topic: s, description: s, action: s, url: link }).passthrough()),
  }).passthrough(),
  "/api/civic/open-meetings": z.object({
    meetings: z.array(z.object({ body: s, type: s, nextDate: s, time: s, location: s,
      virtualOption: z.boolean(), virtualUrl: link, agendaUrl: link, minutesUrl: link,
      publicCommentAllowed: z.boolean(), publicCommentFormat: s,
      livestreamUrl: link, contactEmail: link }).passthrough()),
  }).passthrough(),
  "/api/civic/open-records": z.object({
    requests: z.array(z.object({ category: s, description: s, howToRequest: s,
      fee: s.optional(), responseTime: s.optional(), url: link }).passthrough()),
    tip: s,
  }).passthrough(),
  "/api/civic/parent-rights": info,
  "/api/civic/parenting-resources": z.object({ resources: z.array(named.extend({
    services: z.array(s).optional(), eligibility: s.optional(), ageRange: s.optional(),
  })) }).passthrough(),
  "/api/civic/parking-guide": z.object({
    rules: z.array(z.object({ topic: s, description: s, hours: s.optional(), cost: s.optional() }).passthrough()),
    services: z.array(named), ticketPayUrl: link, towLookupUrl: link,
  }).passthrough(),
  "/api/civic/parks": z.object({
    parks: z.array(z.object({ name: s, type: s, address: s,
      hours: s.optional(), admission: s.optional(), url: link, amenities: z.array(s) }).passthrough()),
  }).passthrough(),
  "/api/civic/parks-finder": z.object({
    parks: z.array(z.object({ name: s, type: s, address: s, highlights: z.array(s),
      hours: s.optional(), fee: s.optional(), url: link, mapUrl: link, amenities: z.array(s) }).passthrough()),
  }).passthrough(),
  "/api/civic/parole-probation": info,
  "/api/civic/patent-rights": info,
  "/api/civic/payday-loans": info,
  "/api/civic/petition-rights": z.object({ info: z.array(z.object({
    topic: s, type: s, description: s, stateRule: s.optional(), yourRight: s,
    url: link, phone: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/pedestrian-rights": z.object({ resources: z.array(named.extend({
    type: s.optional(), howToAccess: s.optional(),
  })) }).passthrough(),
  "/api/civic/pension-rights": info,
  "/api/civic/position-suggestions": z.object({ suggestions: z.array(s).min(1) }).passthrough(),
  "/api/civic/permit-guide": z.object({
    permits: z.array(z.object({ name: s, type: s, description: s, whenNeeded: s,
      avgCost: s, avgTimeline: s, requiredFor: z.array(s), applyUrl: link, phone: link }).passthrough()),
  }).passthrough(),
  "/api/civic/permits": z.object({
    permits: z.array(z.object({ name: s, type: s, description: s, whenNeeded: s,
      avgCost: s, avgTimeline: s, requiredDocs: z.array(s), applyUrl: link, phone: link }).passthrough()),
  }).passthrough(),
  "/api/civic/pest-control": info,
  "/api/civic/pet-licensing": z.object({
    rules: z.array(z.object({ topic: s, description: s, appliesTo: s.optional(), fee: s.optional() }).passthrough()),
    services: z.array(named), requiredVaccinations: z.array(s), licensePortalUrl: link,
  }).passthrough(),
  "/api/civic/phone-directory": z.object({
    entries: z.array(z.object({ name: s, department: s.optional(), description: s.optional(),
      phone: s, url: link, hours: link }).passthrough()),
  }).passthrough(),
  "/api/civic/police-accountability": z.object({ resources: z.array(named.extend({
    howToFile: s.optional(), type: s.optional(),
  })) }).passthrough(),
  "/api/civic/polls": z.object({ polls: z.array(z.object({
    title: s, question: s, options: z.array(s).optional(), results: z.array(z.object({
      option: s, percentage: z.number().optional(), votes: z.number().optional(),
    }).passthrough()),
  }).passthrough()) }).passthrough(),
  "/api/civic/policy-explain": z.object({
    term: s, plainEnglish: s, example: s, whyItMatters: s,
  }).passthrough(),
  "/api/civic/prescription-drugs": z.object({ programs: z.array(named.extend({
    eligibility: s, savings: s.optional(), applicationUrl: link,
  })) }).passthrough(),
  "/api/civic/press-rights": info,
  "/api/civic/price-transparency": z.object({
    rights: z.array(z.object({ topic: s, description: s, action: s, url: link }).passthrough()),
    resources: z.array(named),
  }).passthrough(),
  "/api/civic/prisoner-rights": info,
  "/api/civic/prison-visitation": z.object({
    rights: z.array(z.object({ topic: s, description: s, action: s }).passthrough()),
    resources: z.array(named),
  }).passthrough(),
  "/api/civic/privacy": z.object({
    rights: z.array(z.object({ topic: s, description: s, action: s, url: link }).passthrough()),
    stateProtection: s,
  }).passthrough(),
  "/api/civic/probate-estate": info,
  "/api/civic/propositions": z.object({ propositions: z.array(z.object({
    title: s, description: s, summary: s.optional(), supporters: s.optional(),
    opponents: s.optional(), recommendation: s.optional(), url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/pro-se-litigation": z.object({ resources: z.array(named.extend({
    type: s.optional(), cost: s.optional(), eligibility: s.optional(),
  })) }).passthrough(),
  "/api/civic/public-comments": info,
  "/api/civic/public-comment": z.object({ opportunities: z.array(z.object({
    title: s, body: s, deadline: s, topic: s.optional(), howToComment: s,
    url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/public-defender": z.object({ resources: z.array(named.extend({
    eligibility: s.optional(), services: z.array(s).optional(),
  })) }).passthrough(),
  "/api/civic/public-health": z.object({ services: z.array(named.extend({
    eligibility: s.optional(), phone: link, hours: link,
  })) }).passthrough(),
  "/api/civic/public-meetings": z.object({ meetings: z.array(z.object({
    title: s, date: s, time: s, location: s, description: s.optional(), url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/public-records": z.object({
    stateLaw: s, howToRequest: s, requiredInfo: z.array(s), feeInfo: s,
    responseTime: s, exemptions: z.array(s), appealProcess: s, proTips: z.array(s),
    onlinePortalUrl: link,
  }).passthrough(),
  "/api/civic/public-safety": z.object({
    rights: z.array(z.object({ topic: s, description: s, action: s }).passthrough()),
    programs: z.array(named),
  }).passthrough(),
  "/api/civic/property-tax": z.object({
    assessor: s, assessorUrl: link, assessorPhone: link, taxRateInfo: s,
    paymentDueDates: z.array(s), payOnlineUrl: link,
    exemptions: z.array(z.object({ name: s, description: s, url: link }).passthrough()),
    appealProcess: s, appealDeadline: s.optional(), appealUrl: link,
    seniorFreeze: s.optional(), lookupUrl: link,
  }).passthrough(),
  "/api/civic/real-estate-scams": info,
  "/api/civic/record-sealing": info,
  "/api/civic/recycling": z.object({
    curbsidePickupDay: s, bulkPickupInfo: s, accepted: z.array(s), notAccepted: z.array(s),
    hazardousWasteInfo: s, hazardousWasteUrl: link, electronicsInfo: s, compostInfo: s,
    lookupUrl: link, scheduleUrl: link,
  }).passthrough(),
  "/api/civic/reentry-services": z.object({ rights: z.array(named), services: z.array(named) }).passthrough(),
  "/api/civic/refugee": z.object({ resources: z.array(named.extend({
    eligibility: s.optional(), services: z.array(s).optional(), languages: z.array(s).optional(),
  })) }).passthrough(),
  "/api/civic/religious-liberty": info,
  "/api/civic/rent-control": z.object({
    tenantRights: z.array(s),
    exemptions: z.array(s),
  }).passthrough(),
  "/api/civic/rep-contacts": z.object({ reps: z.array(z.object({
    name: s, office: s, level: s, party: s.optional(), phone: link, email: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/restorative-justice": info,
  "/api/civic/rideshare": info,
  "/api/civic/road-repair": z.object({
    issues: z.array(z.object({ name: s, description: s, reportUrl: link }).passthrough()),
    channels: z.array(named), trackingUrl: link,
  }).passthrough(),
  "/api/civic/rural-aid": z.object({ programs: z.array(named.extend({
    eligibility: s.optional(), applicationUrl: link,
  })) }).passthrough(),
  "/api/civic/school-board": z.object({ items: z.array(z.object({
    topic: s, type: s, date: s, status: s, impact: s, actionUrl: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/schools": z.object({
    districtName: s, superintendent: s, boardMeetingSchedule: s, boardMeetingUrl: link,
    enrollmentUrl: link, numSchools: z.number(), gradeRange: s,
    specialPrograms: z.array(s), currentIssues: z.array(s), budgetNote: s, reportCardUrl: link,
  }).passthrough(),
  "/api/civic/security-deposit": z.object({ rules: z.array(z.object({
    topic: s, description: s, deadline: s.optional(), amount: s.optional(), action: s.optional(),
  }).passthrough()) }).passthrough(),
  "/api/civic/selective-service": info,
  "/api/civic/senior-benefits": z.object({ benefits: z.array(named.extend({
    eligibility: s, application: s.optional(), url: link,
  })) }).passthrough(),
  "/api/civic/senior-housing": z.object({
    options: z.array(named), resources: z.array(named), rights: z.array(z.object({
      topic: s, description: s, action: s,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/senior-services": z.object({ services: z.array(named) }).passthrough(),
  "/api/civic/senior-services-hub": z.object({ services: z.array(named) }).passthrough(),
  "/api/civic/service-animals": info,
  "/api/civic/short-term-rental": info,
  "/api/civic/small-biz-support": z.object({
    programs: z.array(named), startupSteps: z.array(z.object({
      step: z.number(), title: s, description: s, url: link,
    })),
  }).passthrough(),
  "/api/civic/smoking-ordinances": info,
  "/api/civic/social-benefits": z.object({ benefits: z.array(named) }).passthrough(),
  "/api/civic/social-media-rights": info,
  "/api/civic/social-security": z.object({ programs: z.array(named.extend({
    eligibility: s.optional(), benefit: s.optional(), applicationUrl: link,
  })) }).passthrough(),
  "/api/civic/solar-energy": info,
  "/api/civic/special-ed": z.object({ rights: z.array(z.object({
    topic: s, description: s, action: s, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/sports-betting": info,
  "/api/civic/student-debt": info,
  "/api/civic/student-loan": z.object({ programs: z.array(named), tip: s }).passthrough(),
  "/api/civic/substance-abuse": z.object({
    resources: z.array(z.object({ name: s, type: s, description: s, accepts: z.array(s),
      waitTime: s.optional(), cost: s, phone: s, url: link, address: link,
      hours: link, crisis: z.boolean() }).passthrough()),
  }).passthrough(),
  "/api/civic/surveillance-rights": info,
};

export const civicAiSchemasExtraNS: Record<string, z.ZodTypeAny> = schemas;
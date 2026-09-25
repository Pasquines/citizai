import { z } from "zod";

// These are deliberately small contracts: fields which are merely links or
// decorative copy are not made required unless the component renders them.
const s = z.string();
// Route prompts use JSON null for unavailable links/phones.  Accept that
// representation as well as omitted optional presentation links.
const link = s.nullish();
const list = z.array(s);
const infoItem = z.object({
  topic: s, type: s, description: s, stateRule: link, yourRight: link,
  action: link, url: link, phone: link,
});
const info = z.object({ info: z.array(infoItem) });
const resource = z.object({
  name: s, type: s, description: s, url: link, phone: link,
});

export const civicAiSchemasExtraGM: Record<string, z.ZodTypeAny> = {
  "/api/civic/gerrymandering": z.object({ info: z.array(infoItem.extend({ stateContext: s, howToEngage: s })) }),
  "/api/civic/gig-worker-rights": z.object({
    rights: z.array(z.object({ right: s, type: s, description: s, detail: s, status: s, whoItHelps: s, cost: s, phone: link, url: link })),
    resources: z.array(resource), taxTips: z.array(z.object({ title: s, detail: s, savings: s })),
  }),
  "/api/civic/gov-audit-rights": z.object({ rights: z.array(z.object({
    topic: s, type: s, description: s, stateProcess: s, howToAccess: s, cost: s, phone: link, url: link,
  })) }),
  "/api/civic/government-contracts": info,
  "/api/civic/gov-transparency": z.object({
    resources: z.array(resource.extend({ responseTime: s, whatYouCanAccess: s, cost: s })),
    steps: z.array(z.object({ step: z.number(), title: s, description: s, deadline: s, url: link })),
  }),
  "/api/civic/grandparents-rights": info,
  "/api/civic/gun-violence-prevention": info,
  "/api/civic/hate-crime": z.object({ resources: z.array(infoItem.extend({ stateProtection: s, howToAccess: s, cost: s })) }),
  "/api/civic/hazardous-waste": info,
  "/api/civic/hunting-fishing": z.object({ rules: z.array(infoItem.extend({ stateRule: s, howToAccess: s, cost: s })) }),
  "/api/civic/hurricane-prep": z.object({ resources: z.array(infoItem.extend({ localDetail: s, howToAccess: s, cost: s })) }),
  "/api/civic/government-job-boards": z.object({ boards: z.array(z.object({
    agency: s, level: s, description: s, entryLevelSalary: s,
    hiringProcess: s, benefits: z.array(s), examUrl: link, openPositionsUrl: link,
  })) }),
  "/api/civic/grants": z.object({ grants: z.array(z.object({
    name: s, agency: s, type: s, description: s, eligibility: s, amount: s,
    deadline: s, url: link,
  })) }),
  "/api/civic/green-initiatives": z.object({ initiatives: z.array(z.object({
    name: s, type: s, description: s, eligibility: s, benefit: s,
    savingsEstimate: s, deadline: s, url: link,
  })) }),
  "/api/civic/gun-safety": z.object({ laws: z.array(z.object({
    title: s, category: s, description: s, penalty: s,
  })), resources: z.array(resource) }),
  "/api/civic/health-clinics": z.object({ clinics: z.array(z.object({
    name: s, type: s, description: s, address: s, phone: s, hours: s,
    accepts: s, slidingScale: z.boolean(), url: link,
  })) }),
  "/api/civic/health-insurance": z.object({ options: z.array(z.object({
    name: s, type: s, description: s, eligibility: s, cost: s,
    enrollmentPeriod: s, languages: list, phone: link, url: link,
  })) }),
  "/api/civic/health-services": z.object({ services: z.array(z.object({
    name: s, type: s, description: s, address: s, phone: s, website: link,
    free: z.boolean(),
  })) }),
  "/api/civic/heat-relief": z.object({
    resources: z.array(resource.extend({ eligibility: s, cost: s, hours: s, howToAccess: s })),
    safetyTips: z.array(z.object({ tip: s, detail: s, forGroup: s })),
  }),
  "/api/civic/hoa-rights": info,
  "/api/civic/homeless-resources": z.object({ resources: z.array(resource.extend({
    availability: s, accepts: s, pets: z.boolean(), couples: z.boolean(), hours: s,
  })) }),
  "/api/civic/hospital-billing": info,
  "/api/civic/housing": z.object({ programs: z.array(z.object({
    name: s, type: s, description: s, eligibility: s, phone: s,
    url: link, waitlistStatus: s, waitlistNote: s,
  })) }),
  "/api/civic/housing-coop": info,
  "/api/civic/housing-discrimination": info,
  "/api/civic/housing-inspection": z.object({
    inspections: z.array(z.object({
      name: s, type: s, description: s, whenRequired: s, cost: s,
      turnaroundTime: s, scheduleUrl: link, phone: link, url: link,
    })),
    tenantRights: z.array(z.object({ right: s, detail: s })),
    complaintUrl: link,
  }),
  "/api/civic/housing-market": z.object({
    medianHomePrice: s, medianRent: s, priceChange12m: s, priceChangeTrend: s,
    rentChange12m: s, rentChangeTrend: s, inventoryLevel: s, daysOnMarket: s,
    rentalVacancyRate: s, housingOutlook: s,
    keyStats: z.array(z.object({ label: s, value: s })),
    firstTimeBuyerPrograms: z.array(z.object({ name: s, benefit: s, url: link })),
  }),
  "/api/civic/housing-policy": z.object({ programs: z.array(z.object({
    program: s, type: s, status: s, description: s, eligibility: s, applyUrl: link,
  })) }),
  "/api/civic/housing-search": z.object({ programs: z.array(z.object({
    name: s, type: s, description: s, eligibility: s, rentRange: s,
    avgWait: s, waitlistStatus: s, phone: link, url: link, applyUrl: link,
  })) }),
  "/api/civic/housing-voucher": z.object({
    programs: z.array(z.object({
      name: s, type: s, description: s, eligibility: s, howToApply: s,
      paymentStandard: s, waitlistStatus: s, waitlistLength: s, phone: link, url: link,
    })),
    rights: z.array(z.object({ right: s, detail: s })),
  }),
  "/api/civic/immigrant-resources": z.object({ resources: z.array(resource.extend({
    free: z.boolean(), languages: list,
  })) }),
  "/api/civic/immigrant-services": z.object({
    rights: z.array(resource),
    resources: z.array(resource.extend({ servesLanguages: list, cost: s })),
  }),
  "/api/civic/immigration-court": z.object({
    rights: z.array(z.object({ right: s, detail: s, important: s })),
    resources: z.array(resource.extend({ languages: list, cost: s })),
  }),
  "/api/civic/immigration-resources": z.object({ resources: z.array(resource.extend({
    languages: list, services: list, cost: s, emergencyLine: link,
  })) }),
  "/api/civic/indigenous": z.object({
    tribes: z.array(s),
    resources: z.array(resource.extend({ eligibility: s, cost: s, howToAccess: s })),
  }),
  "/api/civic/infrastructure": z.object({ projects: z.array(z.object({
    name: s, type: s, status: s, description: s, timeline: s,
    budget: s, fundingSource: s, url: link,
  })) }),
  "/api/civic/intern-rights": info,
  "/api/civic/issue-map": z.object({ issues: z.array(z.object({
    issue: s, level: s, urgency: s, currentStatus: s, yourRole: s, keyPlayers: list,
  })) }),
  "/api/civic/jobs": z.object({ resources: z.array(resource.extend({
    address: link, eligibility: s, services: list, free: z.boolean(),
  })) }),
  "/api/civic/government-jobs": z.object({ jobs: z.array(z.object({
    title: s, agency: s, type: s, description: s, salary: s, deadline: s, applyUrl: link,
  })) }),
  "/api/civic/job-training": z.object({ programs: z.array(z.object({
    name: s, type: s, description: s, industries: list, eligibility: s,
    duration: s, cost: s, certificationOffered: s, stipendAvailable: z.boolean(),
    phone: link, url: link, applyUrl: link,
  })) }),
  "/api/civic/jury-duty": z.object({
    summonCheckUrl: link, postponeUrl: link, phone: link,
    facts: z.array(z.object({ label: s, value: s, note: link })),
    exemptions: z.array(z.object({ category: s, description: s, howToRequest: s })),
  }),
  "/api/civic/kinship-care": info,
  "/api/civic/landlord-tenant": z.object({
    rights: z.array(z.object({ category: s, right: s, detail: s, ifViolated: s, cost: link })),
    resources: z.array(resource.extend({ cost: s })),
  }),
  "/api/civic/language-access": z.object({
    rights: z.array(z.object({ right: s, detail: s, applies: s, federal: z.boolean() })),
    resources: z.array(resource.extend({ languages: list, cost: s })),
  }),
  "/api/civic/language-programs": z.object({ programs: z.array(resource.extend({
    languages: list, cost: s, eligibility: s, schedule: s,
  })) }),
  "/api/civic/language-services": z.object({ services: z.array(z.object({
    name: s, type: s, description: s, languages: list, cost: s,
    inPerson: z.boolean(), virtual: z.boolean(), schedule: s, phone: link, contactPhone: link, url: link,
  })) }),
  "/api/civic/lead-exposure": z.object({ resources: z.array(infoItem.extend({
    howToAccess: s, cost: s,
  })) }),
  "/api/civic/legal-aid": z.object({ organizations: z.array(z.object({
    name: s, description: s, areas: list, phone: s, url: link,
    free: z.boolean(), incomeLimit: link,
  })) }),
  "/api/civic/legislative-updates": z.object({ updates: z.array(z.object({
    topic: s, chamber: s, status: s, impact: s, urgency: s,
  })) }),
  "/api/civic/legislator-search": z.object({ legislators: z.array(z.object({
    name: s, title: s, party: s, state: s, district: s, chamber: s,
    committees: list, email: link, phone: link, website: link, nextElection: link,
  })) }),
  "/api/civic/lemon-law": info,
  "/api/civic/library-resources": z.object({
    systemName: s, cardSignupUrl: link, digitalLibraryUrl: link, eventCalendarUrl: link,
    services: z.array(resource.extend({ free: z.boolean() })),
    branches: z.array(z.object({ name: s, address: s, hours: s, phone: link, specialServices: list })),
  }),
  "/api/civic/library": z.object({ branches: z.array(z.object({
    name: s, address: s, hours: s, services: list, digitalResources: list,
    cardUrl: link, upcomingProgram: link, url: link,
  })) }),
  "/api/civic/local-business": z.object({ programs: z.array(z.object({
    program: s, agency: s, type: s, description: s, eligibility: s, benefit: s, url: link,
  })) }),
  "/api/civic/local-elections": z.object({ elections: z.array(z.object({
    name: s, type: s, date: s, offices: list, registrationDeadline: s,
    pollsOpen: s, pollsClose: s, earlyVotingDates: s, mailBallotDeadline: s,
    pollFinderUrl: link, sampleBallotUrl: link, electionBoardUrl: link,
  })) }),
  "/api/civic/local-legislation": z.object({ bills: z.array(z.object({
    billNumber: s, title: s, topic: s, sponsor: s, status: s, summary: s,
    impact: s, introducedDate: s, nextAction: s, url: link,
  })) }),
  "/api/civic/local-politics": z.object({ items: z.array(z.object({
    topic: s, status: s, urgency: s, source: s, nextAction: s, howToParticipate: s,
  })) }),
  "/api/civic/medicaid-enrollment": z.object({ programs: z.array(z.object({
    name: s, type: s, description: s, cost: s, incomeLimit: s, whoQualifies: s,
    coverageIncludes: list, enrollmentPeriod: s, howToApply: s, applyUrl: link, phone: link,
  })) }),
  "/api/civic/medical-debt": info,
  "/api/civic/medicare-help": z.object({ programs: z.array(z.object({
    program: s, type: s, description: s, eligibility: s, cost: s,
    enrollmentWindow: s, howToApply: s, phone: link, url: link,
  })) }),
  "/api/civic/mental-health": z.object({ resources: z.array(resource.extend({
    languages: list, cost: s, textLine: link,
  })) }),
  "/api/civic/mental-health-court": z.object({
    courts: z.array(z.object({ name: s, type: s, description: s, eligibility: s, outcome: s, howToApply: s, phone: link, url: link })),
    crisisResources: z.array(resource.extend({ available: s, cost: s })),
  }),
  "/api/civic/military-scra": z.object({ rights: z.array(z.object({
    right: s, type: s, description: s, howToExercise: s, stateBonus: s, cost: s, phone: link, url: link,
  })) }),
  "/api/civic/minimum-wage": z.object({ wages: z.array(z.object({
    topic: s, type: s, currentRate: s, effectiveDate: s, description: s,
    howToAccess: s, cost: s, phone: link, url: link,
  })) }),
  "/api/civic/mobile-home": info,
  "/api/civic/mortgage": z.object({
    programs: z.array(z.object({
      name: s, type: s, description: s, eligibility: s, benefit: s,
      downPayment: s, creditScoreMin: s, phone: link, url: link,
    })),
    tip: s,
  }),
  "/api/civic/mutual-aid": z.object({ networks: z.array(z.object({
    name: s, type: s, neighborhood: s, description: s, needs: list, offers: list,
    howToJoin: s, phone: link, socialMedia: link, url: link,
  })) }),
  "/api/civic/identity-theft": z.object({
    resources: z.array(resource.extend({ cost: s })),
    steps: z.array(z.object({ step: z.number(), title: s, description: s, urgency: s, phone: link, url: link })),
  }),
  "/api/civic/lgbtq-rights": z.object({ rights: z.array(z.object({
    right: s, type: s, description: s, howToExercise: s, stateProtection: s, cost: s, phone: link, url: link,
  })) }),
  "/api/civic/lobbying-ethics": z.object({ info: z.array(infoItem.extend({ howTo: s })) }),
  "/api/civic/mediation-adr": z.object({ info: z.array(z.object({
    topic: s, type: s, description: s, stateDetail: s, howToAccess: s, cost: s, phone: link, url: link,
  })) }),
  "/api/civic/muni-bonds": z.object({ info: z.array(infoItem.extend({ localDetail: s, howToAccess: s })) }),
};
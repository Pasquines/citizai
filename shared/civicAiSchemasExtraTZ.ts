import { z } from "zod";

const s = z.string();
const link = s.optional();
const info = z.object({
  topic: s, type: s, description: s, action: s,
  stateRule: link, phone: link, url: link,
}).passthrough();
const infoHowTo = z.object({
  topic: s, type: s, description: s, howTo: s,
  stateRule: link, phone: link, url: link,
}).passthrough();
const infoYourRight = z.object({
  topic: s, type: s, description: s, yourRight: s,
  stateRule: link, phone: link, url: link,
}).passthrough();
const infoList = z.object({ info: z.array(info) }).passthrough();
const right = z.object({
  topic: s, type: s, description: s, howToExercise: s, cost: s,
  stateRule: link, stateBonus: link, phone: link, url: link,
}).passthrough();
const resource = z.object({
  topic: s, type: s, description: s, howToAccess: s, cost: s,
  stateRule: link, localInfo: link, phone: link, url: link,
}).passthrough();

const schemas: Record<string, z.ZodTypeAny> = {
  "/api/civic/travel-rights": infoList,
  "/api/civic/workplace-privacy": infoList,
  "/api/civic/patent-rights": infoList,
  "/api/civic/student-debt": infoList,
  "/api/civic/religious-liberty": infoList,
  "/api/civic/hazardous-waste": infoList,
  "/api/civic/pension-rights": infoList,
  "/api/civic/service-animals": infoList,
  "/api/civic/press-rights": infoList,
  "/api/civic/zero-waste": infoList,
  "/api/civic/short-term-rental": infoList,
  "/api/civic/mobile-home": infoList,
  "/api/civic/housing-coop": infoList,
  "/api/civic/rideshare": infoList,
  "/api/civic/social-media-rights": infoList,
  "/api/civic/medical-debt": infoList,
  "/api/civic/parent-rights": infoList,
  "/api/civic/worker-cooperatives": infoList,
  "/api/civic/real-estate-scams": infoList,
  "/api/civic/tenant-organizing": infoList,
  "/api/civic/kinship-care": infoList,
  "/api/civic/government-contracts": infoList,
  "/api/civic/tolls": infoList,
  "/api/civic/grandparents-rights": infoList,
  "/api/civic/pest-control": infoList,
  "/api/civic/prisoner-rights": infoList,
  "/api/civic/selective-service": infoList,
  "/api/civic/housing-discrimination": infoList,
  "/api/civic/gun-violence-prevention": infoList,
  "/api/civic/payday-loans": infoList,
  "/api/civic/term-limits": z.object({
    info: z.array(z.object({
      topic: s, type: s, description: s, howToEngage: s,
      stateStatus: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/intern-rights": z.object({ info: z.array(infoYourRight) }).passthrough(),
  "/api/civic/lemon-law": z.object({ info: z.array(infoYourRight) }).passthrough(),
  "/api/civic/petition-rights": z.object({ info: z.array(infoYourRight) }).passthrough(),
  "/api/civic/public-comments": z.object({ info: z.array(infoHowTo) }).passthrough(),
  "/api/civic/lobbying-ethics": z.object({ info: z.array(infoHowTo) }).passthrough(),
  "/api/civic/vaccine-policy": z.object({ info: z.array(infoHowTo) }).passthrough(),
  "/api/civic/wildlife-conservation": z.object({ info: z.array(infoYourRight.extend({ whatToDo: s })) }).passthrough(),
  "/api/civic/record-sealing": z.object({
    info: z.array(z.object({
      topic: s, type: s, description: s, howToAccess: s, cost: s,
      stateRule: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/parole-probation": z.object({ info: z.array(info) }).passthrough(),

  "/api/civic/hunting-fishing": z.object({
    rules: z.array(z.object({
      topic: s, type: s, description: s, howToAccess: s, cost: s,
      stateRule: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/urban-planning": z.object({
    tools: z.array(z.object({
      topic: s, type: s, description: s, howToParticipate: s, cost: s,
      localProcess: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/hurricane-prep": z.object({
    resources: z.array(z.object({
      topic: s, type: s, description: s, howToAccess: s, cost: s,
      localDetail: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/wildfire-prep": z.object({
    resources: z.array(z.object({
      topic: s, type: s, description: s, howToAccess: s, cost: s,
      stateResource: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/lgbtq-rights": z.object({
    rights: z.array(z.object({
      right: s, type: s, description: s, howToExercise: s, cost: s,
      stateProtection: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/security-deposit": z.object({ rules: z.array(right) }).passthrough(),
  "/api/civic/military-scra": z.object({ rights: z.array(right.extend({ right: s }).omit({ topic: true, stateRule: true })) }).passthrough(),
  "/api/civic/open-meeting-law": z.object({ rights: z.array(right) }).passthrough(),
  "/api/civic/union-rights": z.object({ rights: z.array(right.extend({ right: s }).omit({ topic: true })) }).passthrough(),
  "/api/civic/workplace-safety": z.object({ rights: z.array(right.extend({ right: s }).omit({ topic: true, stateRule: true })) }).passthrough(),
  "/api/civic/police-accountability": z.object({ resources: z.array(resource) }).passthrough(),
  "/api/civic/pedestrian-rights": z.object({ resources: z.array(resource) }).passthrough(),
  "/api/civic/public-defender": z.object({ resources: z.array(resource) }).passthrough(),
  "/api/civic/zoning": z.object({ resources: z.array(z.object({
    topic: s, type: s, description: s, howToApply: s,
    fee: link, processingTime: link, phone: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/unhoused": z.object({
    resources: z.array(z.object({
      name: s, type: s, description: s, cost: s, howToAccess: s,
      eligibility: link, hours: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/trafficking": z.object({
    resources: z.array(z.object({
      name: s, type: s, description: s, cost: s, howToAccess: s,
      eligibility: link, phone: link, textLine: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/tax-appeal": z.object({ info: z.array(z.object({
    topic: s, type: s, description: s, howToFile: s, stateDetail: link,
    deadline: link, phone: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/tax-credits": z.object({ credits: z.array(z.object({
    name: s, type: s, description: s, eligibility: s, incomeLimit: s,
    maxAmount: s, claimDeadline: s, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/tax-help": z.object({ resources: z.array(z.object({
    name: s, type: s, description: s, eligibility: s, benefit: s,
    deadline: s, phone: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/taxpayer-receipt": z.object({ lines: z.array(z.object({
    category: s, description: s, target: s, amount: z.number(), percentage: z.number(),
  }).passthrough()) }).passthrough(),
  "/api/civic/tax-prep-help": z.object({
    filingDeadline: s,
    credits: z.array(z.object({ name: s, whoQualifies: s, maxAmount: s, url: link }).passthrough()),
    sites: z.array(z.object({
      name: s, type: s, description: s, address: s, phone: s, cost: s,
      incomeLimit: link, ageRestriction: link, appointmentRequired: z.boolean(),
      url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/tax-prep-resources": z.object({
    filingDeadline: s,
    credits: z.array(z.object({ name: s, eligibility: s, maxValue: s, url: link }).passthrough()),
    sites: z.array(z.object({
      name: s, type: s, description: s, services: z.array(s), eligibilityIncome: link,
      phone: link, schedule: link, walkIn: z.boolean(), url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/trade-law": infoList,
  "/api/civic/traffic-violations": infoList,
  "/api/civic/whistleblower": z.object({ info: z.array(z.object({
    topic: s, type: s, description: s, howToReport: s, stateRule: link,
    potentialReward: link, phone: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/veteran-benefits": z.object({ benefits: z.array(z.object({
    name: s, type: s, description: s, eligibility: s, localResource: s,
    phone: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/youth-activities": z.object({ programs: z.array(z.object({
    name: s, type: s, description: s, ageRange: s, cost: s, schedule: s,
    registrationDeadline: s, scholarshipAvailable: z.boolean(),
    phone: link, registrationUrl: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/transit-access": z.object({
    rights: z.array(z.object({ right: s, law: s, detail: s }).passthrough()),
    programs: z.array(z.object({
      name: s, type: s, description: s, eligibility: s, howToApply: s,
      cost: s, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/wage-theft": z.object({
    minimumWage: s,
    theftTypes: z.array(z.object({ type: s, description: s, example: s }).passthrough()),
    resources: z.array(z.object({
      name: s, resourceType: s, description: s, howToFile: s,
      recoverableDamages: s, cost: s, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/waste-recycling": z.object({
    recyclingPortalUrl: link,
    rules: z.array(z.object({
      material: s, accepted: s, notes: s, prepInstructions: s,
    }).passthrough()),
    services: z.array(z.object({
      name: s, type: s, description: s, schedule: s, cost: s,
      bookingUrl: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/utilities": z.object({ utilities: z.array(z.object({
    provider: s, type: s, avgMonthlyBill: s, billingCycle: s,
    assistanceProgram: s, phone: s, outageUrl: link, payOnlineUrl: link,
    startServiceUrl: link, assistanceUrl: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/occupational-license": z.object({
    licenses: z.array(z.object({
      occupation: s, licenseType: s, type: s, requirements: z.array(s),
    }).passthrough()),
  }).passthrough(),
  "/api/civic/open-records": z.object({
    tip: s.optional(),
    requests: z.array(z.object({
      type: s, requestType: s, description: s, agency: s, howToFile: s,
      fee: link, responseDeadline: link, exemptions: link, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/naturalization": z.object({
    processingTime: s.optional(),
    steps: z.array(z.object({ topic: s, type: s, description: s, requirement: s, howToAccess: s, cost: s, url: link, phone: link }).passthrough()),
    resources: z.array(z.object({ name: s, description: s }).passthrough()),
  }).passthrough(),
  "/api/civic/minimum-wage": z.object({ wages: z.array(z.object({
    topic: s, type: s, description: s, howToAccess: s, cost: s,
    currentRate: link, effectiveDate: link, phone: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/medicare-help": z.object({ programs: z.array(z.object({
    program: s, type: s, description: s, eligibility: s, howToApply: s,
    cost: link, enrollmentWindow: link, phone: link, url: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/transit": z.object({ modes: z.array(z.object({
    mode: s, operator: s, coverage: s, fare: s, fareCard: s, reducedFare: s,
    scheduleUrl: link, tripPlannerUrl: link, appName: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/transportation": z.object({ updates: z.array(z.object({
    route: s, type: s, status: s, update: s, effectiveDate: s, infoUrl: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/vital-records": z.object({ records: z.array(z.object({
    recordType: s, description: s, whoCanRequest: s, documentsNeeded: s,
    fee: s, processingTime: s, officePhone: s, onlineUrl: link, orderOptions: s,
  }).passthrough()) }).passthrough(),
  "/api/civic/unemployment-insurance": z.object({
    weeklyBenefitRange: s,
    steps: z.array(z.object({ step: z.number(), title: s, description: s, deadline: s, url: link }).passthrough()),
    programs: z.array(z.object({
      name: s, type: s, description: s, eligibility: s, maxWeeks: s,
      weeklyBenefit: s, phone: link, url: link,
    }).passthrough()),
  }).passthrough(),
  "/api/civic/school-board": z.object({ items: z.array(z.object({
    topic: link, type: link, date: link, status: link, impact: link, actionUrl: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/open-meetings": z.object({ meetings: z.array(z.object({
    body: link, type: s, nextDate: link, time: link, location: link,
    virtualOption: z.boolean().optional(), publicCommentAllowed: z.boolean().optional(),
    publicCommentFormat: link, agendaUrl: link, minutesUrl: link,
    livestreamUrl: link, virtualUrl: link,
  }).passthrough()) }).passthrough(),
  "/api/civic/substance-abuse": z.object({ resources: z.array(z.object({
    name: link, type: s, description: link, accepts: z.array(s),
    waitTime: link, cost: link, phone: s, url: link, address: link,
    hours: link, crisis: z.boolean().optional(),
  }).passthrough()) }).passthrough(),
};

export const civicAiSchemasExtraTZ: Record<string, z.ZodTypeAny> = schemas;
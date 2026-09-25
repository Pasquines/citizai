import { z } from "zod";

const text = z.string();
const link = text.nullish();
const entry = z.object({ name: text, description: text.optional(), type: text.optional(), url: link, phone: link });
const schemas: Record<string, z.ZodTypeAny> = {};

// Contracts below are intentionally explicit.  No generic list/object fallback is
// used: every collection is based on the response JSON and the component that
// renders it.
schemas["/api/civic/neighborhood-profile"] = z.object({
  neighborhood: text, city: text,
  stats: z.array(z.object({ label: text, value: text, trend: text.optional(), context: text.optional() })),
  recentInvestments: z.array(text), concerns: z.array(text), amenities: z.array(text),
  civicOrgs: z.array(z.object({ name: text, url: link })),
  councilDistrict: link, councilMemberUrl: link,
});
schemas["/api/civic/scam-prevention"] = z.object({
  alerts: z.array(z.object({
    scam: text, type: text, description: text, redFlags: z.array(text),
    howToReport: text, recovery: link, url: link, phone: link,
  })),
});
schemas["/api/civic/sba-resources"] = z.object({
  resources: z.array(z.object({
    name: text, type: text, description: text, eligibility: text,
    targetAudience: z.array(text), maxAmount: link, applicationUrl: link,
    phone: link, localOffice: link, deadline: link, processingTime: link,
  })),
});
schemas["/api/civic/small-business"] = z.object({
  resources: z.array(z.object({
    name: text, type: text, description: text, services: z.array(text),
    eligibility: text, phone: link, url: link, free: z.boolean().optional(),
  })),
});
schemas["/api/civic/voter-guide"] = z.object({
  races: z.array(z.object({
    race: text, candidates: text, keyIssues: text, electionDate: text, votingMethod: text,
  })),
});
schemas["/api/civic/transportation-guide"] = z.object({
  options: z.array(z.object({
    name: text, type: text, description: text, fare: text, coverage: text,
    discounts: z.array(text).optional(), passPrices: link, frequency: link,
    phone: link, app: link, url: link, tripPlannerUrl: link, accessible: z.boolean(),
  })),
});
schemas["/api/civic/tenant-rights"] = z.object({
  state: text, noticeToVacate: text, securityDeposit: text, rentIncreaseNotice: text,
  habitabilityRights: z.array(text), evictionProtections: z.array(text),
  legalAid: z.array(z.object({ name: text, phone: link, url: link })),
  keyLaws: z.array(text), housingCourt: link, housingCourtUrl: link, reportUrl: link,
});
schemas["/api/civic/writing-help"] = z.object({ draft: text });

schemas["/api/civic/naloxone"] = z.object({
  sources: z.array(z.object({
    name: text, type: text, description: text, cost: text, requiresPrescription: z.boolean(),
    address: link, hours: link, phone: link, url: link,
  })),
  overdoseFacts: z.array(z.object({ fact: text, detail: text })),
  emergencyNote: text,
});
schemas["/api/civic/neighborhood-improvement"] = z.object({
  programs: z.array(z.object({
    name: text, type: text, description: text, eligibility: text,
    fundingAmount: link, applicationProcess: text, deadline: link, contact: link, url: link,
  })),
});
schemas["/api/civic/youth-programs"] = z.object({
  programs: z.array(z.object({
    name: text, type: text, ageRange: text, description: text, cost: text, schedule: text,
    location: link, phone: link, url: link,
  })),
});
schemas["/api/civic/senior-transportation"] = z.object({
  services: z.array(z.object({
    name: text, type: text, description: text, eligibility: text, cost: text,
    howToSchedule: text, phone: link, url: link,
  })),
});
schemas["/api/civic/pollution-report"] = z.object({
  localFacts: z.array(z.object({ fact: text, detail: text, risk: text })),
  resources: z.array(z.object({ name: text, type: text, description: text, whatYouCanDo: text })),
});
schemas["/api/civic/safety-alerts"] = z.object({
  alerts: z.array(z.object({
    title: text, type: text, description: text,
    severity: z.enum(["critical", "warning", "advisory"]),
    actionRequired: text, source: link,
  })),
});
schemas["/api/civic/school-resources"] = z.object({
  resources: z.array(entry.extend({ eligibility: text.optional(), grades: text.optional() })),
});
schemas["/api/civic/public-library"] = z.object({
  branches: z.array(entry.extend({ address: link, hours: link })),
  services: z.array(z.object({
    name: text, type: text, description: text, cost: text,
    requiresCard: z.boolean(), url: link,
  })), cardUrl: link,
});
schemas["/api/civic/rent-assistance"] = z.object({
  programs: z.array(z.object({
    name: text, type: text, description: text, eligibility: text,
    maxAssistance: link, processingTime: link,
    applicationStatus: z.enum(["open", "waitlist", "closed", "rolling"]),
    phone: link, url: link, address: link,
  })),
});
schemas["/api/civic/small-claims"] = z.object({
  eligibleClaims: z.array(text), steps: z.array(text), tips: z.array(text),
  collectingJudgment: text, court: text, courtUrl: link, filingFee: text,
  filingUrl: link, hearingTimeline: text, maxLimit: text,
});
schemas["/api/civic/water-quality-report"] = z.object({
  contaminants: z.array(z.object({
    name: text, source: text, epaLimit: text, healthEffect: text,
    status: z.enum(["within-limit", "violation", "monitoring", "unknown"]),
  })),
  resources: z.array(entry.extend({ type: text, cost: text.optional() })), ccrUrl: link,
});
schemas["/api/civic/workers-comp"] = z.object({
  rights: z.array(z.object({ right: text, detail: text })),
  resources: z.array(entry.extend({ type: text, cost: text })),
  steps: z.array(z.object({ step: z.number(), title: text, description: text, deadline: link, url: link })),
  weeklyBenefitRate: text,
});
schemas["/api/civic/volunteer"] = z.object({
  opportunities: z.array(z.object({
    organization: text, cause: text, description: text, commitment: text,
    skills: z.array(text).nullish(), url: link, phone: link,
  })),
});
schemas["/api/civic/volunteer-opps"] = z.object({
  opportunities: z.array(z.object({
    organization: text, role: text, focus: text, commitment: text,
    description: text, website: link,
  })),
});
schemas["/api/civic/voter-registration-guide"] = z.object({
  state: text, registrationDeadline: text, onlineRegistrationUrl: text,
  checkRegistrationUrl: text, pollingPlaceUrl: text, absenteeUrl: link,
  earlyVotingInfo: text, automaticRegistration: z.boolean(), sameDay: z.boolean(),
  preregistration: z.boolean(), preregistrationAge: z.number(),
  idRequired: z.boolean(), idTypes: z.array(text),
  steps: z.array(z.object({ step: z.number(), action: text, detail: text })),
  upcomingElections: z.array(z.object({ name: text, date: text, type: text })),
});
schemas["/api/civic/school-board"] = z.object({
  items: z.array(z.object({
    topic: text, type: text, date: text, status: text, impact: text, actionUrl: link,
  })),
});
schemas["/api/civic/open-meetings"] = z.object({
  meetings: z.array(z.object({
    body: text, type: text, nextDate: text, time: text, location: text,
    virtualOption: z.boolean(), virtualUrl: link, agendaUrl: link, minutesUrl: link,
    publicCommentAllowed: z.boolean(), publicCommentFormat: text,
    livestreamUrl: link, contactEmail: link,
  })),
});
schemas["/api/civic/substance-abuse"] = z.object({
  resources: z.array(z.object({
    name: text, type: text, description: text, accepts: z.array(text),
    waitTime: link, cost: text, phone: text, url: link, address: link, hours: link,
    crisis: z.boolean(),
  })),
});

export const civicAiSchemasNZ: Record<string, z.ZodTypeAny> = schemas;
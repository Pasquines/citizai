import { z } from "zod";

const text = z.string();
const nonEmpty = z.string().trim().min(1);
const url = text.nullish().transform(value => value ?? "");

export const civicChatResponseSchema = z.object({ response: nonEmpty });
export const factCheckResponseSchema = z.object({
  verdict: nonEmpty, explanation: nonEmpty, sources: z.array(text),
});
export const billSearchResponseSchema = z.object({
  bills: z.array(z.object({
    billNumber: text, title: text, status: text, sponsor: text.optional().default(""),
    summary: text, introduced: text.optional().default(""), lastAction: text.optional().default(""),
    url: text, relevance: text.optional().default(""),
  })),
});
export const dailyBriefingResponseSchema = z.object({
  headline: nonEmpty, points: z.array(nonEmpty).min(1), civicTip: nonEmpty,
});
export const votingGuideResponseSchema = z.object({
  registrationUrl: url, registrationDeadlineNote: text,
  checkRegistrationUrl: url,
  votingMethods: z.array(z.object({ method: text, available: z.boolean(), howTo: text })).min(1),
  idRequirements: text, pollingPlaceFinder: url,
  earlyVotingNote: text, absenteeNote: text,
  sampleBallotUrl: url.optional(), language211: z.boolean(), accessibilityNote: text,
});
export const waterQualityResponseSchema = z.object({
  overallRating: z.enum(["excellent", "good", "acceptable", "poor", "unknown"]),
  source: text, lastTested: text,
  contaminants: z.array(z.object({ name: text, level: text, safe: z.boolean(), notes: text })),
  violations: z.array(z.object({ violation: text, date: text, resolved: z.boolean() })),
  reportUrl: url.optional(), provider: text, tips: z.array(text),
});
export const waterUtilityResponseSchema = z.object({
  utilityName: text, serviceArea: text, phone: text, emergencyPhone: text.optional(),
  websiteUrl: url, reportLeakUrl: url.optional(), waterQualityReportUrl: url.optional(),
  billAssistanceUrl: url.optional(), avgMonthlyBill: text, waterSource: text,
  qualityRating: z.enum(["Excellent", "Good", "Fair", "Needs Improvement"]),
  currentAlerts: z.array(text), conservationTips: z.array(text),
  assistancePrograms: z.array(z.object({ name: text, description: text, url: url.optional() })),
});
export const veteranServicesResponseSchema = z.object({
  benefits: z.array(z.object({
    name: text, type: z.enum(["healthcare", "disability", "education", "housing", "employment", "mental-health", "burial", "dependent", "crisis", "legal"]),
    description: text, eligibility: text, annualValue: text.optional(), howToApply: text,
    phone: text.optional(), url: url.optional(), applyUrl: url.optional(),
  })),
  localResources: z.array(z.object({
    name: text, address: text.optional(), phone: text.optional(), url: url.optional(),
    services: z.array(text),
  })),
});
export const electionsResponseSchema = z.object({
  elections: z.array(z.object({
    title: text, date: text, type: text, notes: text.optional(), url: url.optional(),
  })).min(1),
  generatedAt: text.optional(),
});
export const upcomingDeadlinesResponseSchema = z.object({
  deadlines: z.array(z.object({
    name: text, date: text, category: z.enum(["voting", "tax", "benefits", "filing", "permits"]),
    description: text, actionUrl: url.optional(),
  })),
});

export const aiResponseSchemas: Record<string, z.ZodTypeAny> = {
  "/api/civic-chat": civicChatResponseSchema,
  "/api/civic/fact-check": factCheckResponseSchema,
  "/api/bills/search": billSearchResponseSchema,
  "/api/civic/daily-briefing": dailyBriefingResponseSchema,
  "/api/civic/voting-guide": votingGuideResponseSchema,
  "/api/civic/water-quality": waterQualityResponseSchema,
  "/api/civic/water-utility": waterUtilityResponseSchema,
  "/api/civic/veteran-services": veteranServicesResponseSchema,
  "/api/elections/upcoming": electionsResponseSchema,
  "/api/civic/upcoming-deadlines": upcomingDeadlinesResponseSchema,
};
import { z } from "zod";
import { civicAiSchemasAM } from "./civicAiSchemasAM";
import { civicAiSchemasNZ } from "./civicAiSchemasNZ";
import { civicAiSchemasExtraAF } from "./civicAiSchemasExtraAF";
import { civicAiSchemasExtraGM } from "./civicAiSchemasExtraGM";
import { civicAiSchemasExtraNS } from "./civicAiSchemasExtraNS";
import { civicAiSchemasExtraTZ } from "./civicAiSchemasExtraTZ";
import {
  districtInfoResponseSchema, voteByMailResponseSchema,
  localResourcesResponseSchema, personalizedIssuesResponseSchema,
} from "./nonCivicAiSchemas";

// The long-form cards can render missing descriptive copy, but cannot render
// missing collections or call string helpers on a missing item type. Keep
// structural requirements from their endpoint contracts while letting AI omit
// presentation-only scalar fields without rejecting an otherwise usable list.
const methodFieldsByPath: Record<string, string[]> = {
  "/api/civic/career-training": ["cost"],
  "/api/civic/gig-worker-rights": ["status"],
  "/api/civic/gun-safety": ["category"],
  "/api/civic/health-insurance": ["cost"],
  "/api/civic/identity-theft": ["urgency"],
  "/api/civic/jury-duty": ["label"],
  "/api/civic/local-legislation": ["status", "topic"],
  "/api/civic/nonprofit-directory": ["name", "focus", "mission"],
  "/api/civic/phone-directory": ["department"],
  "/api/civic/substance-abuse": ["cost"],
  "/api/civic/tax-help": ["phone"],
  "/api/civic/transportation": ["status"],
  "/api/civic/volunteer-opps": ["focus"],
  "/api/civic/wage-theft": ["resourceType"],
};

function listRenderContract(schema: z.ZodTypeAny, methodFields: string[]): z.ZodTypeAny {
  if (schema instanceof z.ZodObject) {
    const fields: Record<string, z.ZodTypeAny> = {};
    for (const [key, value] of Object.entries(schema.shape) as [string, z.ZodTypeAny][]) {
      const structural = value instanceof z.ZodArray || value instanceof z.ZodObject;
      fields[key] = structural || key === "type" || methodFields.includes(key)
        ? listRenderContract(value, methodFields)
        : value.optional();
    }
    return z.object(fields).passthrough();
  }
  if (schema instanceof z.ZodArray) return z.array(listRenderContract(schema.element as z.ZodTypeAny, methodFields));
  return schema;
}

const longFormCivicSchemas = Object.fromEntries(
  Object.entries({
    ...civicAiSchemasExtraTZ,
    ...civicAiSchemasExtraAF,
    ...civicAiSchemasExtraGM,
    ...civicAiSchemasExtraNS,
  }).map(([path, schema]) => [path, listRenderContract(schema, methodFieldsByPath[path] ?? [])]),
);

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
  ...longFormCivicSchemas,
  ...civicAiSchemasAM,
  ...civicAiSchemasNZ,
  "/api/civic/firearm-rights": z.object({
    laws: z.array(z.object({ topic: text, type: text, description: text })),
  }),
  "/api/civic/first-amendment": z.object({
    rights: z.array(z.object({ right: text, type: text, description: text })),
  }),
  "/api/civic/accessibility": z.object({
    resources: z.array(z.object({
      name: text, type: text, description: text, eligibility: text,
      phone: url.optional(), url: url.optional(),
    })),
  }),
  "/api/civic/local-stats": z.object({
    stats: z.array(z.object({ label: text, value: text, context: text })),
  }),
  "/api/civic/generate-letter": z.object({ letter: nonEmpty }),
  "/api/civic/generate-petition": z.object({
    title: nonEmpty, body: nonEmpty, callToAction: nonEmpty,
  }),
  "/api/civic/district-info": districtInfoResponseSchema,
  "/api/civic/vote-by-mail": voteByMailResponseSchema,
  "/api/civic/local-resources": localResourcesResponseSchema,
  "/api/civic/issues-for-me": personalizedIssuesResponseSchema,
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
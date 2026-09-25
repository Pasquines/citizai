import { z } from "zod";

const text = z.string();

export const districtInfoResponseSchema = z.object({
  congressionalDistrict: text,
  stateLegislativeDistrict: text,
  stateSenatorialDistrict: text,
  countyOrBorough: text,
  municipality: text,
  voterRegistrationUrl: text,
  pollingLocatorUrl: text,
  notes: text,
});

export const voteByMailResponseSchema = z.object({
  state: text,
  applicationDeadline: text,
  returnDeadline: text,
  requestUrl: text,
  notes: text,
  isUniversalVBM: z.boolean(),
});

export const localResourcesResponseSchema = z.array(z.object({
  name: text,
  type: text,
  description: text,
  url: text,
}));

export const personalizedIssuesResponseSchema = z.object({
  issues: z.array(z.object({
    issue: text,
    relevance: text,
    action: text,
    urgency: z.enum(["high", "medium", "low"]),
  })),
});
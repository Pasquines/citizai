import { z } from "zod";

const nonEmptyText = z.string().trim().min(1);

export const reportGuidanceSchema = z.object({
  priority: z.enum(["High", "Medium", "Low"]),
  contacts: z.array(z.object({
    name: nonEmptyText,
    phone: nonEmptyText,
    website: nonEmptyText,
    description: nonEmptyText,
  })).min(1),
  onlineReporting: z.object({
    available: z.boolean(),
    url: nonEmptyText.optional(),
    description: nonEmptyText.optional(),
  }).refine(
    (reporting) => !reporting.available || (Boolean(reporting.url) && Boolean(reporting.description)),
    "Online reporting requires a URL and description",
  ),
  expectedTimeframe: nonEmptyText,
  tips: z.array(nonEmptyText).min(1),
});

export type ReportGuidance = z.infer<typeof reportGuidanceSchema>;
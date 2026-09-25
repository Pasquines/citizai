import { z } from "zod";

const strings = z.array(z.string());
const objectList = z.array(z.object({ type: z.string() }).passthrough());

const accessibilityMap = z.object({
  locations: z.array(z.object({ features: strings }).passthrough()),
  programs: objectList,
}).passthrough();

const accessToJustice = z.object({
  resources: z.array(z.object({ practiceAreas: strings }).passthrough()),
}).passthrough();

const adoption = z.object({
  paths: z.array(z.object({ requirements: strings }).passthrough()),
}).passthrough();

const advanceDirective = z.object({
  documents: objectList, resources: objectList,
}).passthrough();

const airQuality = z.object({
  healthTips: strings, sensitiveGroups: strings, localSources: strings,
  improvementInitiatives: strings,
}).passthrough();

const animalRights = z.object({
  rights: objectList,
}).passthrough();

const artsDirectory = z.object({
  venues: z.array(z.object({ upcomingEvents: strings }).passthrough()),
  grants: objectList,
}).passthrough();

const bankruptcy = z.object({
  chapters: z.array(z.object({ pros: strings, cons: strings }).passthrough()),
  resources: objectList,
}).passthrough();

const benefitAppeals = z.object({
  processes: z.array(z.object({ denialReasons: strings, steps: strings }).passthrough()),
  resources: objectList,
}).passthrough();

const budgetSimulator = z.object({
  categories: objectList,
}).passthrough();

const quiz = z.object({
  questions: z.array(z.object({ options: strings }).passthrough()),
}).passthrough();

const civicTech = z.object({
  tools: objectList,
}).passthrough();

const simpleLists: Record<string, z.ZodTypeAny> = {
  "/api/civic/animal-rights": animalRights,
  "/api/civic/bicycle-rights": z.object({ resources: objectList }).passthrough(),
  "/api/civic/bike-rights": z.object({ rights: objectList }).passthrough(),
  "/api/civic/criminal-justice-reform": z.object({ resources: objectList }).passthrough(),
  "/api/civic/disaster-relief": z.object({
    steps: objectList, programs: objectList,
  }).passthrough(),
  "/api/civic/eviction-protection": z.object({
    steps: objectList, resources: objectList,
  }).passthrough(),
  "/api/civic/food-bank-finder": z.object({ resources: objectList }).passthrough(),
  "/api/civic/food-inspection": z.object({
    resources: objectList, tips: objectList,
  }).passthrough(),
  "/api/civic/landlord-tenant": z.object({
    rights: objectList, resources: objectList,
  }).passthrough(),
  "/api/civic/language-access": z.object({
    rights: objectList, resources: objectList,
  }).passthrough(),
  "/api/civic/language-programs": z.object({
    programs: z.array(z.object({ languages: strings }).passthrough()),
  }).passthrough(),
  "/api/civic/language-services": z.object({
    services: z.array(z.object({ languages: strings }).passthrough()),
  }).passthrough(),
  "/api/civic/library": z.object({
    branches: z.array(z.object({ services: strings, digitalResources: strings }).passthrough()),
  }).passthrough(),
  "/api/civic/library-resources": z.object({
    services: objectList,
    branches: z.array(z.object({ specialServices: strings }).passthrough()),
  }).passthrough(),
  "/api/civic/local-elections": z.object({
    elections: z.array(z.object({ offices: strings }).passthrough()),
  }).passthrough(),
  "/api/civic/juvenile-justice": z.object({
    rights: objectList, process: objectList, resources: objectList,
  }).passthrough(),
  "/api/civic/immigration-resources": z.object({
    resources: z.array(z.object({ languages: strings, services: strings }).passthrough()),
  }).passthrough(),
  "/api/civic/immigrant-services": z.object({
    rights: objectList,
    resources: z.array(z.object({ servesLanguages: strings }).passthrough()),
  }).passthrough(),
};

export const civicAiSchemasAM: Record<string, z.ZodTypeAny> = {
  "/api/civic/accessibility-map": accessibilityMap,
  "/api/civic/access-to-justice": accessToJustice,
  "/api/civic/adoption": adoption,
  "/api/civic/advance-directive": advanceDirective,
  "/api/civic/air-quality": airQuality,
  "/api/civic/arts-directory": artsDirectory,
  "/api/civic/bankruptcy": bankruptcy,
  "/api/civic/benefit-appeals": benefitAppeals,
  "/api/civic/budget-simulator": budgetSimulator,
  "/api/civic/civics-quiz": quiz,
  "/api/civic/civic-tech": civicTech,
  ...simpleLists,
};
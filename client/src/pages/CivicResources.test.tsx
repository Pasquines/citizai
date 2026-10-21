// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./CivicResources.tsx", import.meta.url), "utf8");
const components = [...source.matchAll(/<(Civic[A-Z]\w*)\b/g)].map(match => match[1]);

describe("Civic resources duplicate regression", () => {
  it("renders each civic tool at most once", () => {
    const counts = new Map<string, number>();
    for (const component of components) counts.set(component, (counts.get(component) ?? 0) + 1);
    expect([...counts].filter(([, count]) => count > 1)).toEqual([]);
  });

  it.each([
    "CivicResourceLibrary", "CivicGovAgencyGuide", "CivicPartyFinder",
    "CivicContactDirectory", "CivicVotingGuideStatic", "CivicAmendmentTracker",
    "CivicLegislatorSearch", "CivicCivicQuiz", "CivicChildcareResources", "CivicNaturalization",
  ])("preserves the existing %s tool", component => {
    expect(components.filter(name => name === component)).toHaveLength(1);
  });
});

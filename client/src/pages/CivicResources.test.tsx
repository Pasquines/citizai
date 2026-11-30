// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The page lists tools from a registry and mounts one only when it's opened.
const registry = readFileSync(new URL("./civic-resources-tools.ts", import.meta.url), "utf8");
const ids = [...registry.matchAll(/\{ id: "(Civic\w+)", title: ("(?:[^"\\]|\\.)*")/g)].map(m => ({ id: m[1], title: JSON.parse(m[2]) as string }));

describe("Civic resources catalog", () => {
  it("lists each tool and each title once", () => {
    expect(new Set(ids.map(t => t.id)).size).toBe(ids.length);
    expect(new Set(ids.map(t => t.title.toLowerCase())).size).toBe(ids.length);
  });

  it.each([
    "CivicResourceLibrary", "CivicGovAgencyGuide", "CivicPartyFinder",
    "CivicContactDirectory", "CivicVotingGuideStatic", "CivicAmendmentTracker",
    "CivicLegislatorSearch", "CivicCivicQuiz", "CivicChildcareResources", "CivicNaturalization",
  ])("keeps the %s tool", component => {
    expect(ids.filter(tool => tool.id === component)).toHaveLength(1);
  });

  it("assigns every tool a tab", () => {
    expect(registry).not.toMatch(/tab: "(?!directory|voting|government|rights|housing|work|help|community|learn")/);
  });
});

import { describe, expect, it } from "vitest";
import { LEGISLATURE_ACTIONS, jurisdictionFromChamber, legislatureActions } from "./legislature-actions";

describe("legislature actions", () => {
  it("only links to official https pages, with both languages", () => {
    for (const actions of Object.values(LEGISLATURE_ACTIONS)) {
      for (const link of [...actions.lawmakers, ...(actions.takePart ? [actions.takePart] : [])]) {
        expect(link.url).toMatch(/^https:\/\/(www\.)?(congress\.gov|dccouncil\.gov|senado\.pr\.gov|camara\.pr\.gov|legvi\.org|guamlegislature\.gov|cnmileg\.net|mgaleg\.maryland\.gov|whosmy\.vga\.virginia\.gov|vga\.virginia\.gov)\//);
        expect(link.en).toBeTruthy();
        expect(link.es).toBeTruthy();
      }
    }
  });

  it("covers the bill search jurisdictions it has verified pages for", () => {
    for (const j of ["us", "dc", "pr", "vi", "gu", "mp", "md", "va"]) expect(legislatureActions(j)?.lawmakers.length).toBeGreaterThan(0);
    expect(legislatureActions("as")).toBeNull();
    expect(legislatureActions("PR")?.lawmakers).toHaveLength(2);
  });

  it("maps update chamber labels to jurisdictions", () => {
    expect(jurisdictionFromChamber("U.S. Congress")).toBe("us");
    expect(jurisdictionFromChamber("PR")).toBe("pr");
  });
});

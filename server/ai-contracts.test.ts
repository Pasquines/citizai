// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { aiResponseSchemas } from "../shared/aiResponse";
import { civicAiSchemasNZ } from "../shared/civicAiSchemasNZ";

const appSource = readFileSync(new URL("./routes.ts", import.meta.url), "utf8");
const legislationSource = readFileSync(new URL("./legislation/routes.ts", import.meta.url), "utf8");
const routeSource = `${appSource}\n${legislationSource}`;

// These handlers assemble their response from non-JSON source data or a
// separately parsed result, so their array key does not occur in a prompt.
const assembledResponses = new Set([
  "/api/civic/taxpayer-receipt",
  "/api/civic/childcare",
  "/api/civic/position-suggestions",
  "/api/civic/legislative-updates",
  "/api/civic/local-legislation",
]);

describe("civic list contracts", () => {
  it("checks the registered official legislative handlers as assembled lists, not AI prompts", () => {
    expect(appSource).toContain("registerLegislationRoutes(app)");
    for (const [path, field] of [
      ["/api/civic/legislative-updates", "updates"],
      ["/api/civic/local-legislation", "bills"],
    ]) {
      const start = legislationSource.indexOf(`app.post("${path}"`);
      expect(start, `${path} must have a registered POST handler`).toBeGreaterThanOrEqual(0);
      const next = legislationSource.indexOf("app.post(", start + 20);
      const handler = legislationSource.slice(start, next < 0 ? undefined : next);
      expect(handler).toContain("legislativeSearch(");
      expect(handler).toMatch(new RegExp(`\\b${field}\\s*:`));
    }
  });

  it("registers only real endpoints and matches list keys in the generating handler", () => {
    for (const [path, schema] of Object.entries(aiResponseSchemas)) {
      if (!path.startsWith("/api/civic/")) continue;
      const start = routeSource.indexOf(`app.post("${path}"`);
      expect(start, `${path} must have a POST route`).toBeGreaterThanOrEqual(0);
      const next = routeSource.indexOf("app.post(", start + 20);
      const handler = routeSource.slice(start, next < 0 ? undefined : next);
      if (!(schema instanceof z.ZodObject) || assembledResponses.has(path)) continue;

      for (const [field, value] of Object.entries(schema.shape)) {
        if (!(value instanceof z.ZodArray)) continue;
        expect(handler, `${path} must generate ${field}[]`).toContain(`"${field}"`);
        const promptItem = handler.match(new RegExp(`"${field}"\\s*:\\s*\\[\\s*([{"'])`))?.[1];
        if (promptItem && value.element instanceof z.ZodObject) {
          expect(promptItem, `${path} ${field}[] must contain objects`).toBe("{");
        } else if (promptItem && value.element instanceof z.ZodString) {
          expect(promptItem, `${path} ${field}[] must contain strings`).toBe('"');
        }
        if (!(value.element instanceof z.ZodObject)) continue;
        for (const [nested, nestedValue] of Object.entries(value.element.shape)) {
          if (nestedValue instanceof z.ZodArray) {
            expect(handler, `${path} must generate ${field}[].${nested}[]`).toContain(`"${nested}"`);
          }
          if (path in civicAiSchemasNZ && !nestedValue.isOptional()) {
            expect(handler, `${path} must generate ${field}[].${nested}`).toContain(`"${nested}"`);
          }
        }
      }
    }
  });
});
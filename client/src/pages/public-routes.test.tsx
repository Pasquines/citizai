import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const app = readFileSync("client/src/App.tsx", "utf8");
const publicSwitch = app.slice(app.indexOf("<TooltipProvider><Toaster /><Suspense fallback={<PageLoading />}><Switch>"));

describe("public information routes", () => {
  it.each([
    "/about", "/get-involved", "/privacy", "/terms", "/partners", "/partners/newsrooms", "/partners/governments",
    "/partners/civic-organizations", "/partners/developers", "/partners/funders",
  ])("%s is matched outside the signed-in gate", path => {
    const position = publicSwitch.indexOf(`path="${path}"`);
    expect(position).toBeGreaterThan(-1);
    expect(position).toBeLessThan(publicSwitch.indexOf('component={AppRouter}'));
  });

  it("keeps About discoverable from the landing introduction, footer, and signed-in help", () => {
    const landing = readFileSync("client/src/pages/Landing.tsx", "utf8");
    const help = readFileSync("client/src/pages/HelpCenter.tsx", "utf8");
    const footer = readFileSync("client/src/components/SiteFooter.tsx", "utf8");
    expect(landing).toContain("<SiteFooter mapCredit />");
    const header = readFileSync("client/src/components/SiteHeader.tsx", "utf8");
    expect(landing).toContain("<SiteHeader transparent />");
    expect(header).toContain('href: "/about"');
    expect(landing.match(/href="\/about"/g)).toHaveLength(1);
    expect(footer).toContain('href: "/about"');
    expect(footer).toContain('href: "/partners"');
    expect(landing).toContain("Why we're building Citizai");
    expect(landing).toContain("Por qué estamos creando Citizai");
    expect(help).toContain('href="/about"');
    expect(header).toContain('href: "/partners"');
  });

  it.each(["about", "partnerships"])("%s keeps phone controls accessible and fully disables reduced motion", page => {
    const css = readFileSync(`client/src/pages/${page}.css`, "utf8");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("min-width: 44px");
    expect(css).toContain("position: absolute !important");
    expect(css).not.toMatch(/min-width:\s*(?:36|40)px/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("animation: none !important");
    expect(css).toContain("transition: none !important");
    expect(css).not.toMatch(/transition:\s*[^;]*\b(?:padding|width|height)\b/);
  });
});

// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { enUS, esES } from "@clerk/localizations";
import { readFileSync } from "node:fs";
import { AuthBrandingShell } from "./AuthBrandingShell";
import {
  getClerkAppearance,
  getClerkLocalization,
} from "./auth-config";

afterEach(cleanup);

describe("Citizai authentication branding", () => {
  it.each([
    ["en", "Back to Citizai", "Civic information for your community."],
    ["es", "Volver a Citizai", "Información cívica, para tu comunidad."],
  ] as const)("renders branded %s shell links and copy", (language, backLabel, intro) => {
    render(
      <AuthBrandingShell language={language} basePath="/civic" theme="light">
        <div>Clerk widget</div>
      </AuthBrandingShell>,
    );

    expect(screen.getByRole("img", { name: "Citizai" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Citizai" }).getAttribute("href")).toBe("/civic");
    expect(screen.getByRole("link", { name: backLabel }).getAttribute("href")).toBe("/civic");
    expect(screen.getByText(intro)).toBeTruthy();
    // The sign-in header stays minimal; the site footer below carries the other links.
    const header = document.querySelector(".citizai-auth-header") as HTMLElement;
    expect(within(header).queryByRole("link", { name: /about|acerca/i })).toBeNull();
    expect(document.querySelector("footer.citizai-footer")).toBeTruthy();
  });

  it("uses the official Clerk localizations and unchanged route patterns", () => {
    expect(getClerkLocalization("en")).toBe(enUS);
    expect(getClerkLocalization("es")).toBe(esES);
    const app = readFileSync("client/src/App.tsx", "utf8");
    expect(app).toContain('<Route path="/sign-in/*?" component={SignInPage}');
    expect(app).toContain('<Route path="/sign-up/*?" component={SignUpPage}');
    expect(app).toContain('<SignIn routing="path" path={`${basePath}/sign-in`}');
    expect(app).toContain('<SignUp routing="path" path={`${basePath}/sign-up`}');
    expect(app).toContain("publishableKey={clerkPubKey}");
    expect(app).toContain("proxyUrl={clerkProxyUrl}");
  });

  it.each(["light", "dark"] as const)("produces %s Clerk appearance with clear contrast and targets", (theme) => {
    const appearance = getClerkAppearance(theme);
    const foreground = appearance.variables.colorForeground;
    const contrastColor = (hex: string) => {
      const channels = hex.match(/[a-f\d]{2}/gi)!.map((value) => parseInt(value, 16) / 255);
      const [r, g, b] = channels.map((value) =>
        value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const background = contrastColor(appearance.variables.colorBackground);
    const text = contrastColor(foreground);
    const primaryBackground = contrastColor(appearance.variables.colorPrimary);
    const primaryText = contrastColor(appearance.elements.formButtonPrimary.color);

    expect((Math.max(background, text) + 0.05) / (Math.min(background, text) + 0.05)).toBeGreaterThanOrEqual(4.5);
    expect((Math.max(primaryBackground, primaryText) + 0.05) / (Math.min(primaryBackground, primaryText) + 0.05)).toBeGreaterThanOrEqual(4.5);
    expect(appearance.variables.fontFamily).toContain("Roboto");
    expect(appearance.variables.borderRadius).toBe("0.375rem");
    expect(appearance.elements.formButtonPrimary.minHeight).toBe("44px");
    expect(appearance.elements.socialButtonsBlockButton.backgroundColor).toBe("#FFFFFF");
    expect(appearance.elements.socialButtonsBlockButton.minHeight).toBe("44px");
    expect(appearance.variables.colorBackground).toBe(theme === "dark" ? "#121D2B" : "#FFFFFF");
  });
});

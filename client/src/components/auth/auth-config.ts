import { enUS, esES } from "@clerk/localizations";
import { shadcn } from "@clerk/themes";
import type { AuthLanguage } from "./auth-language";

export function getClerkLocalization(language: AuthLanguage) {
  return language === "es" ? esES : enUS;
}

export function getClerkAppearance(theme: "light" | "dark") {
  const dark = theme === "dark";
  // Brand night palette in dark mode (navy surfaces, brand red action); AA contrast throughout.
  const foreground = dark ? "#F1F5F8" : "#171717";
  const mutedForeground = dark ? "#B1BCC9" : "#4A4A4A";
  const background = dark ? "#121D2B" : "#FFFFFF";
  const inputBackground = dark ? "#0A131F" : "#FFFFFF";
  const primary = dark ? "#D0254D" : "#B31947";
  const primaryForeground = "#FFFFFF";
  const border = dark ? "#4E637E" : "#777777";
  const danger = dark ? "#FFB4AB" : "#B3261E";

  return {
    theme: shadcn,
    options: {
      socialButtonsPlacement: "top" as const,
      socialButtonsVariant: "blockButton" as const,
    },
    variables: {
      colorPrimary: primary,
      colorForeground: foreground,
      colorMutedForeground: mutedForeground,
      colorDanger: danger,
      colorBackground: background,
      colorInput: inputBackground,
      colorInputForeground: foreground,
      colorNeutral: foreground,
      fontFamily: "Roboto, ui-sans-serif, system-ui, sans-serif",
      borderRadius: "0.375rem",
    },
    elements: {
      rootBox: "citizai-clerk-root w-full flex justify-center",
      cardBox: "citizai-clerk-card w-[440px] max-w-full overflow-hidden",
      card: "citizai-clerk-card-inner",
      footer: "citizai-clerk-footer",
      headerTitle: { color: foreground },
      headerSubtitle: { color: mutedForeground },
      socialButtonsBlockButtonText: { color: "#202124" },
      formFieldLabel: { color: foreground },
      footerActionLink: { color: dark ? "#F4A9C2" : "#8E123D" },
      footerActionText: { color: mutedForeground },
      dividerText: { color: mutedForeground },
      identityPreviewEditButton: { color: dark ? "#F4A9C2" : "#8E123D" },
      formFieldSuccessText: { color: dark ? "#A7F3D0" : "#166534" },
      alertText: { color: dark ? "#FFDAD6" : "#8C1D18" },
      logoBox: { display: "none" },
      logoImage: { display: "none" },
      socialButtonsBlockButton: {
        minHeight: "44px",
        color: "#202124",
        backgroundColor: "#FFFFFF",
        border: "1px solid #6B6B6B",
        borderRadius: "0.375rem",
      },
      formButtonPrimary: {
        minHeight: "44px",
        backgroundColor: primary,
        color: primaryForeground,
        borderRadius: "0.375rem",
      },
      formFieldInput: {
        minHeight: "44px",
        backgroundColor: inputBackground,
        color: foreground,
        border: `1px solid ${border}`,
        borderRadius: "0.375rem",
      },
      footerAction: { backgroundColor: background },
      dividerLine: { backgroundColor: border },
      alert: { backgroundColor: dark ? "#4B2424" : "#FFF1F0" },
      otpCodeFieldInput: { color: foreground, backgroundColor: inputBackground },
      formFieldRow: { color: foreground },
      main: { backgroundColor: background },
    },
  };
}

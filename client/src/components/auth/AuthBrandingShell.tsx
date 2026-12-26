import type { ReactNode } from "react";
import { Link } from "wouter";
import citizaiIcon from "@assets/Citizai_icon_1773704198364.png";
import type { AuthLanguage } from "./auth-language";
import "./auth.css";
import { introItem } from "@/lib/page-motion";
import { SiteFooter } from "@/components/SiteFooter";

export function AuthBrandingShell({
  children,
  language,
  basePath,
  theme,
  note,
}: {
  children: ReactNode;
  language: AuthLanguage;
  basePath: string;
  theme: "light" | "dark";
  /** Shown under the sign-in or sign-up form. */
  note?: ReactNode;
}) {
  const spanish = language === "es";

  return (
    <>
    <main className={`citizai-auth ${theme === "dark" ? "dark" : ""}`} lang={language}>
      <header className="citizai-auth-header">
        <Link className="citizai-auth-brand" href={`~${basePath || "/"}`} aria-label="Citizai">
          <img src={citizaiIcon} alt="Citizai" className="citizai-auth-logo" />
          <span>Citizai</span>
        </Link>
        <Link className="citizai-auth-home-link" href={`~${basePath || "/"}`}>
          <span aria-hidden="true">← </span>{spanish ? "Volver a Citizai" : "Back to Citizai"}
        </Link>
      </header>

      <section className="citizai-auth-content" data-motion-page aria-label={spanish ? "Autenticación" : "Authentication"}>
        <div className="citizai-auth-intro" {...introItem(0)}>
          <p>{spanish ? "Información cívica, para tu comunidad." : "Civic information for your community."}</p>
        </div>
        <div className="citizai-auth-widget" {...introItem(1)}>{children}</div>
        {note && <div className="citizai-auth-note" {...introItem(2)}>{note}</div>}
      </section>
    </main>
    <SiteFooter />
    </>
  );
}

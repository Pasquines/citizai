import { Link } from "wouter"

/** "By signing up, you agree to our terms and privacy policy", with both linked. */
export function SignUpConsent({ language, absolute = false, className }: { language: string; absolute?: boolean; className?: string }) {
  const es = language === "es"
  // Inside the auth screens, "~" keeps links absolute to the site root.
  const href = (path: string) => (absolute ? `~${path}` : path)
  const link = "underline underline-offset-4 hover:text-foreground"
  return (
    <p className={className} data-testid="signup-consent">
      {es ? "Al registrarte, aceptas nuestros " : "By signing up, you agree to our "}
      <Link href={href("/terms")} className={link}>{es ? "términos" : "terms"}</Link>
      {es ? " y nuestra " : " and "}
      <Link href={href("/privacy")} className={link}>{es ? "política de privacidad" : "privacy policy"}</Link>
      .
    </p>
  )
}

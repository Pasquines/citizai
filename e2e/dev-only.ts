export function assertDevelopmentTestAccess(
  env: Record<string, string | undefined> = process.env,
  requestedUrl?: string,
): string {
  // REPLIT_DEPLOYMENT is Replit's documented published-runtime indicator.
  // REPLIT_ENVIRONMENT can be "production" inside the editor as well.
  if (env.NODE_ENV !== "development" || env.REPLIT_DEPLOYMENT) {
    throw new Error("Signed-in tests are allowed only in development, never deployments.");
  }
  if (!env.CLERK_SECRET_KEY?.startsWith("sk_test_") ||
      !(env.CLERK_PUBLISHABLE_KEY ?? env.VITE_CLERK_PUBLISHABLE_KEY)?.startsWith("pk_test_")) {
    throw new Error("Signed-in tests require Clerk development keys from Replit Secrets.");
  }
  const base = new URL(requestedUrl ?? (env.REPLIT_DEV_DOMAIN ? `https://${env.REPLIT_DEV_DOMAIN}` : "http://127.0.0.1:5000"));
  const local = ["localhost", "127.0.0.1"].includes(base.hostname) && base.protocol === "http:" && base.port === "5000";
  const preview = base.hostname === env.REPLIT_DEV_DOMAIN && base.protocol === "https:" && !base.port;
  if ((!local && !preview) || base.username || base.password || base.pathname !== "/" || base.search || base.hash) {
    throw new Error("Signed-in tests may target only this development preview or local port 5000.");
  }
  return base.origin;
}

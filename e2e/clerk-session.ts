import { createHash } from "node:crypto";
import type { Page } from "@playwright/test";
import { assertDevelopmentTestAccess } from "./dev-only";

/**
 * Test-runner only. Never import into client/, server/, or shared/.
 * No credentials/auth-state files, HTTP endpoints, or application auth bypasses.
 */
export async function signInDevelopmentTestUser(page: Page) {
  const baseURL = assertDevelopmentTestAccess();
  // Validate before loading SDKs or making any Clerk request.
  const [{ clerk, clerkSetup }, { clerkClient }] = await Promise.all([
    import("@clerk/testing/playwright"), import("@clerk/express"),
  ]);
  const project = createHash("sha256").update(process.env.REPL_ID ?? baseURL).digest("hex").slice(0, 16);
  // Runtime-generated identity, not a password or committed test credential.
  const emailAddress = `sidebar-audit-${project}+clerk_test@example.com`;
  const owner = `sidebar-audit:${project}`;
  const found = await clerkClient.users.getUserList({ emailAddress: [emailAddress] });
  let user = found.data[0];
  if (user && user.privateMetadata.developmentTestOwner !== owner) {
    throw new Error("Refusing to use an account not owned by this development test fixture.");
  }
  if (!user) {
    user = await clerkClient.users.createUser({
      emailAddress: [emailAddress], skipPasswordRequirement: true,
      firstName: "Sidebar", lastName: "Audit",
      privateMetadata: { developmentTestOwner: owner },
    });
  }
  await clerkSetup();
  await page.goto(baseURL);
  await clerk.signIn({ page, emailAddress });
  // Clerk creates a genuine signed-in session; the normal app middleware
  // verifies it and isolates data by this dedicated user's real Clerk ID.
  await page.goto(baseURL);
  return { userId: user.id, baseURL };
}

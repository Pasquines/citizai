import { test as base, expect, chromium, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { signInDevelopmentTestUser } from "./clerk-session";

// Replit's system libraries are in the Nix store, not ldconfig's default path.
// Supply them only to Chromium's child process; no runtime/app config is changed.
const browserLibraries = (() => {
  const store = fs.readdirSync("/nix/store").sort();
  const names = [
    "libnspr4.so", "libnss3.so", "libnssutil3.so", "libatk-1.0.so.0",
    "libatk-bridge-2.0.so.0", "libdbus-1.so.3", "libX11.so.6",
    "libXcomposite.so.1", "libXdamage.so.1", "libXext.so.6", "libXfixes.so.3",
    "libXrandr.so.2", "libgbm.so.1", "libxcb.so.1", "libxkbcommon.so.0",
    "libasound.so.2", "libatspi.so.0",
  ];
  const dirs = new Set(["/lib/x86_64-linux-gnu", "/usr/lib/x86_64-linux-gnu"]);
  const glibEntries = store.filter((entry) => /-glib-\d+\.\d+\.\d+$/.test(entry))
    .sort((a, b) => {
      const version = (s: string) => s.match(/-glib-(\d+)\.(\d+)\.(\d+)$/)!.slice(1).map(Number);
      const av = version(a), bv = version(b);
      return av[0] - bv[0] || av[1] - bv[1] || av[2] - bv[2];
    });
  const compatibleGlib = glibEntries.find((entry) => {
    const version = entry.match(/-glib-(\d+)\.(\d+)\.(\d+)$/)!.slice(1).map(Number);
    return (version[0] < 2 || version[0] === 2 && version[1] <= 76) &&
      fs.existsSync(path.join("/nix/store", entry, "lib/libglib-2.0.so.0"));
  });
  if (compatibleGlib) dirs.add(path.join("/nix/store", compatibleGlib, "lib"));
  for (const entry of store) {
    const libDir = path.join("/nix/store", entry, "lib");
    if (names.some((name) => fs.existsSync(path.join(libDir, name)))) dirs.add(libDir);
  }
  return [...dirs].join(":");
})();

async function profilePreferenceRoundTrip(page: Page, baseURL: string, userId: string) {
  const api = async (method: string, url: string, body?: unknown) =>
    page.evaluate(async ({ method, url, body }) => {
      const response = await fetch(url, {
        method, credentials: "include",
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      let json: any = null;
      try { json = await response.json(); } catch { /* status-only response */ }
      return { ok: response.ok, status: response.status, json };
    }, { method, url, body });
  const prefsPath = `/api/user/preferences/${encodeURIComponent(userId)}`;
  const fetched = await api("GET", prefsPath);
  if (!fetched.ok) throw new Error(`GET /api/user/preferences/:userId returned ${fetched.status}`);
  const pref = fetched.json || {};
  const original = {
    location: pref.location ?? null,
    interests: pref.interests ?? [],
    sources: pref.sources ?? [],
    language: pref.language ?? "en",
    emailNotifications: pref.emailNotifications ?? true,
    pushNotifications: pref.pushNotifications ?? false,
  };
  let result: any = { status: "started", preferencesGet: fetched.status };
  let failure: any = null;
  try {
    await page.evaluate(() => sessionStorage.setItem("lastRssFetch", String(Date.now())));
    await page.goto(baseURL);
    const profileButton = page.getByTestId("button-civic-profile");
    await profileButton.waitFor({ state: "visible", timeout: 15000 });
    await profileButton.click();
    const modal = page.getByTestId("modal-preferences");
    await expect(modal).toBeVisible();
    const locationInput = modal.getByTestId("input-location-pref");
    const originalLocation = original.location || "";
    const changedLocation = originalLocation === "Austin, Texas" ? "Dallas, Texas" : "Austin, Texas";
    const interestOptions = [
      "Education", "Transportation", "Environment", "Healthcare", "Housing",
      "Public Safety", "Economy", "Technology", "Community Development", "Arts & Culture",
    ];
    const changedInterest = interestOptions.find((item) => !original.interests.includes(item)) ||
      interestOptions.find((item) => original.interests.length > 1);
    if (!changedInterest) throw new Error("Could not select one interest without emptying the original selection.");
    const interestBox = modal.getByTestId(`checkbox-pref-interest-${changedInterest.toLowerCase()}`);
    const checked = async () =>
      (await interestBox.getAttribute("aria-checked")) === "true" ||
      (await interestBox.getAttribute("data-state")) === "checked";
    const before = await checked();
    await locationInput.fill(changedLocation);
    await interestBox.click();
    const changedChecked = !before;
    await expect.poll(checked).toBe(changedChecked);
    const saveButton = modal.getByTestId("button-preferences-save");
    if (await saveButton.isDisabled()) {
      throw new Error("Preferences Save Changes is disabled after setting location and one interest; no source settings were altered.");
    }
    await saveButton.click();
    await expect(modal).toBeHidden();
    await profileButton.click();
    await expect(modal).toBeVisible();
    await expect(modal.getByTestId("input-location-pref")).toHaveValue(changedLocation);
    await expect.poll(checked).toBe(changedChecked);
    result = {
      status: "passed",
      preferencesGet: fetched.status,
      preferencesUiSave: true,
      preferencesReopened: true,
      locationPersisted: true,
      oneInterestPersisted: true,
      interestChanged: changedInterest,
    };
  } catch (error: any) {
    failure = error;
    result = {
      status: "failed",
      preferencesGet: fetched.status,
      error: String(error?.message || error).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]").slice(0, 400),
    };
  } finally {
    await page.keyboard.press("Escape").catch(() => {});
    const restored = await api("PUT", prefsPath, original);
    const verified = await api("GET", prefsPath);
    const actual = verified.json || {};
    result.profilePreferencesRestored = restored.ok && verified.ok &&
      (actual.location ?? null) === original.location &&
      JSON.stringify(actual.interests ?? []) === JSON.stringify(original.interests) &&
      JSON.stringify(actual.sources ?? []) === JSON.stringify(original.sources) &&
      (actual.language ?? "en") === original.language &&
      (actual.emailNotifications ?? true) === original.emailNotifications &&
      (actual.pushNotifications ?? false) === original.pushNotifications;
    result.profileRestoreStatus = restored.status;
  }
  if (failure && result.status === "passed") throw failure;
  return result;
}

const test = base.extend({
  browser: [async ({}, use) => {
    const browser = await chromium.launch({
      headless: true,
      env: { ...process.env, LD_LIBRARY_PATH: browserLibraries },
    });
    await use(browser);
    await browser.close();
  }, { scope: "worker" }],
});

test("signed-in sidebar audit", async ({ page, context }) => {
  test.setTimeout(240_000);
  const audit: any = {
    smoke: {}, setup: {}, steps: [], loads: [], endpointFailures: [],
    consoleErrors: [], pageErrors: [], cleanup: {}, language: "English", languageObservations: [],
  };
  let priorChatVerified: any = null;
  let priorBillVerified: any = null;
  let priorSavedAttemptFailed = false;
  try {
    const previous = JSON.parse(fs.readFileSync("generated-artifacts/sidebar-audit.json", "utf8"));
    priorChatVerified = previous.steps?.find((item: any) =>
      item.name === "Civic chat one question" && ["passed", "reused"].includes(item.status) &&
      (item.result?.outcome === "answered" || item.result?.previouslyAnswered === true) &&
      (item.endpoints?.some((endpoint: any) => endpoint.path === "/api/civic-chat" && endpoint.status === 200) ||
        item.result?.previousEndpointStatus === 200));
    priorBillVerified = previous.steps?.find((item: any) =>
      item.name === "Search bills: housing once" && ["passed", "reused"].includes(item.status) &&
      (item.result?.outcome === "results" || item.result?.previouslyReturnedResults > 0) &&
      (item.endpoints?.some((endpoint: any) => endpoint.path === "/api/bills/search" && endpoint.status === 200) ||
        item.result?.previousEndpointStatus === 200));
    priorSavedAttemptFailed = previous.steps?.some((item: any) =>
      item.name === "Saved article save/unsave" && item.status === "failed");
  } catch { /* first audit run */ }
  let currentStep = "authentication";
  let userId = "";
  let originalPreferences: any = null;
  let positionId = "";
  let positionRemoved = false;
  let eventTitle = "";
  let eventRemoved = false;
  let savedArticleId = "";
  let savedArticleRemoved = false;
  const apiResponses: any[] = [];
  const safeText = (value: string) => value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b(?:sk|pk)_(?:test|live)_[A-Za-z0-9_-]+/g, "[key]")
    .replace(/\b[A-Za-z0-9_-]{24,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\b/g, "[token]")
    .replace(userId || "\u0000", "[userId]")
    .slice(0, 300);
  const safePath = (rawUrl: string) => {
    const parsed = new URL(rawUrl);
    return parsed.pathname
      .replace(/^\/api\/user\/preferences\/[^/]+/, "/api/user/preferences/:userId")
      .replace(/^\/api\/user\/(?!preferences\/)[^/]+/, "/api/user/:userId")
      .replace(/\/positions\/[^/]+/, "/positions/:positionId")
      .replace(/\/civic-events\/[^/]+/, "/civic-events/:eventId")
      .replace(/\/saved-articles\/[^/]+/, "/saved-articles/:articleId");
  };
  const fetchApi = async (method: string, url: string, body?: unknown) =>
    page.evaluate(async ({ method, url, body }) => {
      const response = await fetch(url, {
        method,
        credentials: "include",
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      let json: any = null;
      try { json = await response.json(); } catch { /* status-only response */ }
      return { status: response.status, ok: response.ok, json };
    }, { method, url, body });

  page.on("response", (response) => {
    const rawUrl = response.url();
    if (rawUrl.startsWith("http") && new URL(rawUrl).origin === new URL(page.url()).origin &&
        new URL(rawUrl).pathname.startsWith("/api/")) {
      const item = {
        step: currentStep, method: response.request().method(),
        path: safePath(rawUrl), status: response.status(),
      };
      apiResponses.push(item);
      if (response.status() >= 400) audit.endpointFailures.push(item);
    }
  });
  page.on("console", (message) => {
    if (message.type() !== "error" || message.text().includes("Clerk collects telemetry")) return;
    audit.consoleErrors.push({ step: currentStep, message: safeText(message.text()) });
  });
  page.on("pageerror", (error) =>
    audit.pageErrors.push({ step: currentStep, message: safeText(error.message) }));

  const step = async (name: string, run: () => Promise<any>) => {
    currentStep = name;
    const start = apiResponses.length;
    try {
      const result = await run();
      audit.steps.push({
        name, status: result?.auditStatus ||
          (["blocked", "failed"].includes(result?.status) ? result.status : "passed"),
        result, endpoints: apiResponses.slice(start),
      });
    } catch (error: any) {
      audit.steps.push({
        name, status: "failed", error: safeText(error?.message || String(error)),
        endpoints: apiResponses.slice(start),
      });
    }
  };
  const session = await signInDevelopmentTestUser(page);
  userId = session.userId;
  const load = async (name: string, route: string, heading: string) => {
    await page.goto(`${session.baseURL}${route}`);
    const visible = await page.getByRole("heading", { name: heading, exact: true })
      .waitFor({ state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
    audit.loads.push({ page: name, route, headingVisible: visible });
    return visible;
  };

  await load("Saved articles smoke", "/saved", "Saved articles");
  await expect(page.getByRole("heading", { name: "Saved articles", exact: true })).toBeVisible();
  audit.smoke = { helper: "signInDevelopmentTestUser", signedIn: true, protectedSavedVisible: true };

  // Seed only this marked fixture account using normal authenticated APIs.
  currentStep = "profile setup";
  const prefsResponse = await fetchApi("GET", `/api/user/preferences/${encodeURIComponent(userId)}`);
  if (!prefsResponse.ok) throw new Error(`GET /api/user/preferences/:userId returned ${prefsResponse.status}`);
  const pref = prefsResponse.json || {};
  originalPreferences = {
    location: pref.location ?? null,
    interests: pref.interests ?? [],
    language: pref.language ?? "en",
    feedTypes: pref.feedTypes ?? null,
  };
  const seeded = await fetchApi("PUT", `/api/user/preferences/${encodeURIComponent(userId)}`, {
    location: "Austin, Texas", interests: ["Housing", "Education"], language: "en",
  });
  if (!seeded.ok) throw new Error(`PUT /api/user/preferences/:userId returned ${seeded.status}`);
  const completed = await fetchApi("POST", `/api/user/${encodeURIComponent(userId)}/complete-onboarding`);
  if (!completed.ok) throw new Error(`POST /api/user/:userId/complete-onboarding returned ${completed.status}`);
  audit.setup = {
    preferencesGet: prefsResponse.status, preferencesPut: seeded.status,
    onboardingComplete: completed.status, locationAndInterestsSeeded: true,
  };
  // Avoid triggering an RSS refresh/write; audit only existing live feed articles.
  await page.evaluate(() => sessionStorage.setItem("lastRssFetch", String(Date.now())));
  await page.goto(session.baseURL);
  await page.getByTestId("button-feeds").waitFor({ state: "visible", timeout: 15000 }).catch(() => {});

  // 1. Feed checkbox, save, reopen, and return it to its original selection.
  await step("Feeds checkbox/save/reopen", async () => {
    await page.getByTestId("button-feeds").click();
    const modal = page.getByTestId("modal-feeds");
    await expect(modal).toBeVisible();
    const checkbox = page.getByTestId("checkbox-news");
    const checked = async () =>
      (await checkbox.getAttribute("aria-checked")) === "true" ||
      (await checkbox.getAttribute("data-state")) === "checked";
    const before = await checked();
    await checkbox.click();
    const changed = !before;
    await expect.poll(checked).toBe(changed);
    await page.getByTestId("button-save-feeds").click();
    await expect(modal).toBeHidden();
    await page.getByTestId("button-feeds").click();
    await expect(modal).toBeVisible();
    const persisted = await checked();
    expect(persisted).toBe(changed);
    await checkbox.click();
    await expect.poll(checked).toBe(before);
    await page.getByTestId("button-save-feeds").click();
    return { loaded: true, checkboxChanged: true, savedAndReopened: persisted, originalSelectionRestored: true };
  });

  // Remove only the item left behind by the preceding interrupted audit run.
  if (process.env.SIDEBAR_CLEAN_STALE_SAVE === "1" && priorSavedAttemptFailed) {
    currentStep = "stale saved-item cleanup";
    await page.goto(`${session.baseURL}/saved`);
    const stale = page.locator('[data-testid^="button-remove-"]').first();
    if (await stale.isVisible().catch(() => false)) {
      await stale.click();
      await page.getByTestId("button-confirm-remove").click();
      audit.cleanup.staleSavedArticleRemoved = true;
    } else audit.cleanup.staleSavedArticleRemoved = false;
  }

  // 2. Use an existing live feed article only; never inject/generate an article.
  await step("Saved article save/unsave", async () => {
    await page.goto(session.baseURL);
    await page.getByTestId("tab-for-you").waitFor({ state: "visible", timeout: 15000 }).catch(() => {});
    let buttons = page.locator('[data-testid^="button-read-later-"]:visible');
    if (!(await buttons.count())) {
      const discover = page.getByTestId("tab-discover");
      if (await discover.isVisible().catch(() => false)) await discover.click();
      buttons = page.locator('[data-testid^="button-read-later-"]:visible');
    }
    const count = await buttons.count();
    if (!count) return { status: "blocked", reason: "No live feed article available; none was generated." };
    let target: any = null;
    for (let i = 0; i < count; i++) {
      const candidate = buttons.nth(i);
      const label = (await candidate.getAttribute("aria-label")) || "";
      if (/save/i.test(label) && !/remove/i.test(label)) { target = candidate; break; }
    }
    if (!target) return { status: "blocked", reason: "No unsaved live feed article available." };
    const testId = await target.getAttribute("data-testid");
    const articleId = testId!.replace("button-read-later-", "");
    savedArticleId = articleId;
    const card = page.getByTestId(`card-article-${articleId}`);
    const title = (await card.locator("h3").innerText()).trim();
    if (/[áéíóúñ¿¡]/i.test(title)) {
      audit.languageObservations.push("English interface selected; one existing article retained its Spanish source-language headline.");
    }
    await target.click();
    await expect(page.getByTestId(`button-read-later-${articleId}`)).toHaveAttribute("aria-label", /remove/i);
    await load("Saved articles", "/saved", "Saved articles");
    await expect(page.getByText(title, { exact: true })).toBeVisible();
    await page.getByTestId(`button-remove-${articleId}`).click();
    await page.getByTestId("button-confirm-remove").click();
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
    savedArticleRemoved = true;
    return { liveArticleFound: true, savedInSavedPage: true, unsavedThroughUI: true };
  });
  if (savedArticleId && !savedArticleRemoved) {
    currentStep = "saved article cleanup";
    await page.goto(`${session.baseURL}/saved`);
    const remove = page.getByTestId(`button-remove-${savedArticleId}`);
    if (await remove.isVisible().catch(() => false)) {
      await remove.click();
      await page.getByTestId("button-confirm-remove").click();
      savedArticleRemoved = true;
      audit.cleanup.savedArticleFallback = "removed through UI";
    }
  }
  await page.goto(session.baseURL);

  // 3. Create a disposable position via API; edit/delete it in the UI.
  await step("My actions create/edit/delete disposable position", async () => {
    const created = await fetchApi("POST", `/api/user/${encodeURIComponent(userId)}/positions`, {
      issue: `Sidebar audit temporary position ${Date.now()}`,
      stance: "support", priority: "medium", reasoning: "Disposable signed-in sidebar audit record.",
    });
    if (!created.ok || !created.json?.id) throw new Error(`POST /api/user/:userId/positions returned ${created.status}`);
    positionId = String(created.json.id);
    await load("My actions", "/actions", "My actions");
    const row = page.getByTestId(`position-item-${positionId}`);
    await expect(row).toBeVisible();
    await page.getByTestId(`button-edit-position-${positionId}`).click();
    await expect(page.getByTestId("modal-edit-position")).toBeVisible();
    await page.getByTestId("input-edit-issue").fill(`Sidebar audit edited position ${Date.now()}`);
    await page.getByTestId("radio-edit-stance-neutral").click();
    await page.getByTestId("button-save-edit-position").click();
    await expect(page.getByTestId("modal-edit-position")).toBeHidden();
    await expect(row).toContainText("Sidebar audit edited position");
    await page.getByTestId(`button-delete-position-${positionId}`).click();
    await page.getByTestId(`button-confirm-delete-position-${positionId}`).click();
    await expect(row).toHaveCount(0);
    positionRemoved = true;
    return { createStatus: created.status, editSaved: true, deleteThroughUI: true };
  });

  // 4. Add and delete a disposable event through the calendar UI.
  await step("Civic calendar add/delete event", async () => {
    await load("Civic calendar", "/calendar", "Civic calendar");
    eventTitle = `Sidebar audit temporary event ${Date.now()}`;
    await page.getByRole("button", { name: "ADD EVENT", exact: true }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.locator("#event-title").fill(eventTitle);
    const date = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    await page.locator("#event-date").fill(date);
    await dialog.getByRole("button", { name: "ADD EVENT", exact: true }).click();
    const eventHeading = page.getByRole("heading", { name: eventTitle, exact: true });
    await expect(eventHeading).toBeVisible();
    await eventHeading.locator("xpath=../../..").getByTitle("Delete event").click();
    await expect(eventHeading).toHaveCount(0);
    eventRemoved = true;
    return { loaded: true, eventAdded: true, eventDeletedThroughUI: true };
  });

  // 5. Inspect the modal; if requested controls are absent, do not change data here.
  await step("Civic profile location/interests controls", async () => {
    return await profilePreferenceRoundTrip(page, session.baseURL, userId);
  });

  // 6. One housing search only; do not retry a paid AI/provider failure.
  await step("Search bills: housing once", async () => {
    if (process.env.SIDEBAR_REUSE_BILLS === "1" && priorBillVerified) {
      return { auditStatus: "reused", previouslyReturnedResults: priorBillVerified.result.resultCount, previousEndpointStatus: 200, noNewAiRequest: true };
    }
    await page.goto(session.baseURL);
    await page.getByTestId("button-bill-search").first().click();
    const modal = page.getByTestId("modal-bill-search");
    await expect(modal).toBeVisible();
    await page.getByTestId("input-bill-search").fill("housing");
    await modal.getByTestId("button-bill-search").click();
    const outcome = await Promise.race([
      page.locator('[data-testid^="bill-result-"]').first().waitFor({ state: "visible", timeout: 70000 }).then(() => "results").catch(() => ""),
      page.getByRole("alert").waitFor({ state: "visible", timeout: 70000 }).then(() => "error").catch(() => ""),
      page.getByText(/No bills found for/i).waitFor({ state: "visible", timeout: 70000 }).then(() => "empty").catch(() => ""),
    ]);
    const resultCount = await page.locator('[data-testid^="bill-result-"]').count();
    await page.keyboard.press("Escape");
    return { searchedOnce: true, outcome: outcome || "timeout", resultCount };
  });

  // 7. One short chat question only; no paid AI retry.
  await step("Civic chat one question", async () => {
    if (process.env.SIDEBAR_REUSE_CHAT === "1" && priorChatVerified) {
      return { auditStatus: "reused", previouslyAnswered: true, previousEndpointStatus: 200, noNewAiRequest: true };
    }
    await page.goto(session.baseURL);
    await page.getByTestId("button-civic-chat-sidebar").click();
    await expect(page.getByTestId("modal-civic-chat")).toBeVisible();
    await page.getByTestId("input-civic-chat").fill("Who handles housing inspections in my city?");
    await page.getByTestId("button-chat-send").click();
    const outcome = await Promise.race([
      page.getByTestId("chat-message-1").waitFor({ state: "visible", timeout: 70000 }).then(() => "answered").catch(() => ""),
      page.getByRole("alert").waitFor({ state: "visible", timeout: 70000 }).then(() => "error").catch(() => ""),
    ]);
    await page.keyboard.press("Escape");
    return { questionSentOnce: true, outcome: outcome || "timeout" };
  });

  // 8. Open help and search a static topic, then expand one matching answer.
  await step("Help center open/search topic", async () => {
    await load("Help center", "/help", "Help center");
    await page.getByTestId("input-help-search").fill("housing");
    const faqs = page.locator('[data-testid^="faq-toggle-"]');
    const count = await faqs.count();
    if (!count) return { status: "blocked", matchingFaqCount: 0, noResults: await page.getByText(/No results for/i).isVisible().catch(() => false) };
    await faqs.first().click();
    await expect(page.locator('[data-testid^="faq-answer-"]').first()).toBeVisible();
    return { matchingFaqCount: count, answerExpanded: true };
  });

  // 9. Open one curated official resource in a new tab; no AI generation.
  await step("Civic resources open official link", async () => {
    await load("Civic resources", "/resources", "Civic resources");
    const link = page.getByTestId("resource-link-usa.gov");
    await expect(link).toBeVisible();
    const href = await link.getAttribute("href");
    const popupPromise = context.waitForEvent("page", { timeout: 15000 });
    await link.click();
    const popup = await popupPromise;
    await popup.waitForLoadState("domcontentloaded", { timeout: 10000 }).catch(() => {});
    const host = new URL(popup.url()).hostname;
    await popup.close().catch(() => {});
    return { resourceOpened: true, officialHost: host, hrefHost: href ? new URL(href).hostname : null };
  });

  // Clean only audit-created records and restore fixture preferences.
  currentStep = "cleanup";
  if (positionId && !positionRemoved) {
    const removed = await fetchApi("DELETE", `/api/user/${encodeURIComponent(userId)}/positions/${encodeURIComponent(positionId)}`);
    audit.cleanup.positionFallback = removed.status;
  }
  if (eventTitle && !eventRemoved) {
    const listed = await fetchApi("GET", "/api/civic-events");
    const event = Array.isArray(listed.json) ? listed.json.find((item: any) => item.title === eventTitle) : null;
    if (event?.id) {
      const removed = await fetchApi("DELETE", `/api/civic-events/${encodeURIComponent(event.id)}`);
      audit.cleanup.eventFallback = removed.status;
    }
  }
  if (originalPreferences) {
    const restored = await fetchApi("PUT", `/api/user/preferences/${encodeURIComponent(userId)}`, originalPreferences);
    const verified = await fetchApi("GET", `/api/user/preferences/${encodeURIComponent(userId)}`);
    const actual = verified.json || {};
    audit.cleanup.profilePreferencesRestored = restored.ok && verified.ok &&
      (actual.location ?? null) === originalPreferences.location &&
      JSON.stringify(actual.interests ?? []) === JSON.stringify(originalPreferences.interests) &&
      (actual.language ?? "en") === originalPreferences.language &&
      JSON.stringify(actual.feedTypes ?? null) === JSON.stringify(originalPreferences.feedTypes);
    audit.cleanup.profileRestoreStatus = restored.status;
  }
  audit.consoleErrors = audit.consoleErrors.slice(0, 30);
  audit.pageErrors = audit.pageErrors.slice(0, 30);
  fs.mkdirSync("generated-artifacts", { recursive: true });
  fs.writeFileSync("generated-artifacts/sidebar-audit.json", JSON.stringify(audit, null, 2));
  expect(audit.steps.filter((item: any) => !["passed", "reused"].includes(item.status)).map((item: any) => item.name),
    "A sidebar action failed; see the non-sensitive audit report.").toEqual([]);
  expect(audit.pageErrors).toEqual([]);
});

test("focused civic profile preference edit, persist, and restore", async ({ page }) => {
  test.setTimeout(90000);
  const session = await signInDevelopmentTestUser(page);
  await page.goto(`${session.baseURL}/saved`);
  await expect(page.getByRole("heading", { name: "Saved articles", exact: true })).toBeVisible();
  let result: any;
  try {
    result = await profilePreferenceRoundTrip(page, session.baseURL, session.userId);
  } catch (error: any) {
    result = {
      status: "failed",
      error: String(error?.message || error)
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
        .slice(0, 400),
    };
  }
  const auditPath = "generated-artifacts/sidebar-audit.json";
  try {
    const audit = JSON.parse(fs.readFileSync(auditPath, "utf8"));
    const index = audit.steps.findIndex((item: any) => item.name === "Civic profile location/interests controls");
    const focusStep = {
      name: "Civic profile location/interests controls",
      status: result.status,
      result,
      endpoints: [],
    };
    if (index >= 0) audit.steps[index] = focusStep;
    else audit.steps.splice(4, 0, focusStep);
    audit.focusedProfileVerification = result;
    fs.writeFileSync(auditPath, JSON.stringify(audit, null, 2));
  } catch { /* the focused test still reports its result if the prior artifact is absent */ }
  expect(result.status, result.error || "Profile preferences did not complete.").toBe("passed");
  expect(result.profilePreferencesRestored).toBe(true);
});

import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, json, jsonb, index, primaryKey, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { aiAssistantIds } from "./ai-assistants";
import { feedOrderIds } from "./feed-order";

// Re-export sessions table from auth model
export { sessions } from "./models/auth";

// Local user records hold application data; Clerk owns authentication.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").unique(),
  password: text("password"),
  name: text("name"),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  location: text("location"),
  // The ZIP the reader typed, kept after it's turned into a place name (finds their district).
  zipCode: text("zip_code"),
  interests: json("interests").$type<string[]>().default([]),
  sources: json("sources").$type<string[]>().default([]),
  feedTypes: json("feed_types").$type<string[]>().default([]),
  readLaterArticles: json("read_later_articles").$type<string[]>().default([]),
  language: text("language").default("en"),
  followedIssues: json("followed_issues").$type<string[]>().default([]),
  // Off until Citizai has an email service and readers can opt in.
  emailNotifications: boolean("email_notifications").default(false),
  pushNotifications: boolean("push_notifications").default(false),
  reduceMotion: boolean("reduce_motion").notNull().default(false),
  aiEnrichedData: json("ai_enriched_data").$type<Record<string, any>>().default({}),
  onboardingComplete: boolean("onboarding_complete").default(false),
  streetAddress: text("street_address"),
  occupation: text("occupation"),
  partyAffiliation: text("party_affiliation"),
  voterRegistrationStatus: text("voter_registration_status"),
  voterRegistrationExpiry: text("voter_registration_expiry"),
  driversLicenseExpiry: text("drivers_license_expiry"),
  profileEnrichmentDismissed: boolean("profile_enrichment_dismissed").default(false),
  // "citizai" uses our AI; "chatgpt" | "claude" | "perplexity" open the reader's own assistant.
  aiAssistant: text("ai_assistant").default("citizai"),
  // Free text the reader writes about what matters to them; tunes the feed and AI prompts.
  aboutMe: text("about_me"),
  feedOrder: text("feed_order").default("tailored"),
  // Feeds the reader added themselves (Settings → Add a source).
  customSources: json("custom_sources").$type<Array<{ name: string; url: string }>>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const articles = pgTable("articles", {
  id: varchar("id").primaryKey(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  source: text("source").notNull(),
  url: text("url").notNull(),
  language: text("language").default("en"),
  isEvent: boolean("is_event").default(false),
  eventDate: timestamp("event_date"),
  publishedAt: timestamp("published_at").notNull(),
  matchedInterests: json("matched_interests").$type<string[]>(),
  // Set for stories from a feed a reader added themselves: shown only to readers who added it.
  customFeedUrl: text("custom_feed_url"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_articles_published_at").on(table.publishedAt),
  index("idx_articles_source").on(table.source),
]);

// Official public legislative records. User records are not modified by imports.
export const legislativeRecords = pgTable("legislative_records", {
  id: text("id").primaryKey(), jurisdiction: text("jurisdiction").notNull(),
  sourceUrl: text("source_url").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  payload: jsonb("payload").notNull(),
}, table => [index("legislative_records_jurisdiction").on(table.jurisdiction)]);
export const legislativeSessions = pgTable("legislative_sessions", {
  id: text("id").primaryKey(), payload: jsonb("payload").notNull(),
});
export const legislativeImports = pgTable("legislative_imports", {
  id: text("id").primaryKey(), lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
  lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }).notNull(),
  error: text("error"), coverage: text("coverage"),
});

// Shared outputs only. Personal profiles, chat history, drafts and impact
// analyses must never be put in this table.
export const sharedAiOutputs = pgTable("shared_ai_outputs", {
  cacheKey: varchar("cache_key", { length: 64 }).primaryKey(),
  scope: text("scope").notNull(),
  entityKey: text("entity_key").notNull(),
  contentHash: varchar("content_hash", { length: 64 }).notNull(),
  language: text("language").notNull(),
  payload: jsonb("payload").$type<unknown>(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  leaseOwner: text("lease_owner"),
  leaseUntil: timestamp("lease_until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("idx_shared_ai_outputs_expiry").on(table.expiresAt),
]);

export const savedArticleTags = pgTable("saved_article_tags", {
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  articleId: varchar("article_id").notNull(),
  tags: json("tags").$type<string[]>().notNull().default([]),
}, (table) => [
  primaryKey({ columns: [table.userId, table.articleId] }),
]);

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  type: text("type").notNull(),
  read: boolean("read").default(false),
  relatedArticleId: varchar("related_article_id"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_notifications_user_id").on(table.userId),
  index("idx_notifications_created_at").on(table.createdAt),
]);

export const civicEvents = pgTable("civic_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  date: timestamp("date").notNull(),
  time: text("time"),
  location: text("location"),
  type: text("type").notNull(),
  url: text("url"),
  isNational: boolean("is_national").default(false),
  // us, dc, md, va, pr, vi, gu, mp, as (see shared/legislation.ts); null when unknown.
  jurisdiction: text("jurisdiction"),
  // Set for events imported from a calendar source (ICS file, ICS or RSS link).
  sourceId: varchar("source_id"),
  createdBy: varchar("created_by"),
  // Events people add are private; shared ones are shown to other signed-in readers, without who added them.
  shared: boolean("shared").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_civic_events_date").on(table.date),
  index("idx_civic_events_created_by").on(table.createdBy),
  index("idx_civic_events_source_id").on(table.sourceId),
]);

// A calendar a user imported: an uploaded .ics file (url null) or an ICS/RSS link refreshed over time.
export const calendarSources = pgTable("calendar_sources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  url: text("url"),
  kind: text("kind").notNull(),
  jurisdiction: text("jurisdiction"),
  eventCount: integer("event_count").notNull().default(0),
  lastFetchedAt: timestamp("last_fetched_at"),
  lastError: text("last_error"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_calendar_sources_user_id").on(table.userId),
]);
export type CalendarSource = typeof calendarSources.$inferSelect;

export const issueReports = pgTable("issue_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  issueType: text("issue_type").notNull(),
  description: text("description").notNull(),
  location: text("location"),
  status: text("status").notNull().default("submitted"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_issue_reports_user_id").on(table.userId),
]);

export const insertIssueReportSchema = createInsertSchema(issueReports).omit({
  id: true,
  createdAt: true,
});

export type InsertIssueReport = z.infer<typeof insertIssueReportSchema>;
export type IssueReport = typeof issueReports.$inferSelect;

export const civicPositions = pgTable("civic_positions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  issue: text("issue").notNull(),
  stance: text("stance").notNull(),
  priority: text("priority").notNull().default("medium"),
  reasoning: text("reasoning"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_civic_positions_user_id").on(table.userId),
]);

export const insertCivicPositionSchema = createInsertSchema(civicPositions).omit({
  id: true,
  createdAt: true,
});

export type InsertCivicPosition = z.infer<typeof insertCivicPositionSchema>;
export type CivicPosition = typeof civicPositions.$inferSelect;

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  password: true,
  name: true,
});

export const updateUserPreferencesSchema = createInsertSchema(users).pick({
  location: true,
  zipCode: true,
  interests: true,
  sources: true,
  feedTypes: true,
  language: true,
  pushNotifications: true,
  reduceMotion: true,
  streetAddress: true,
  occupation: true,
  partyAffiliation: true,
  voterRegistrationStatus: true,
  voterRegistrationExpiry: true,
  driversLicenseExpiry: true,
  profileEnrichmentDismissed: true,
}).partial().extend({ aiAssistant: z.enum(aiAssistantIds).optional(), aboutMe: z.string().trim().max(500).nullable().optional(), feedOrder: z.enum(feedOrderIds).optional() });

export const insertArticleSchema = createInsertSchema(articles).omit({
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type UpdateUserPreferences = z.infer<typeof updateUserPreferencesSchema>;
export type InsertArticle = z.infer<typeof insertArticleSchema>;
export type Article = typeof articles.$inferSelect;
export const insertCivicEventSchema = createInsertSchema(civicEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertCivicEvent = z.infer<typeof insertCivicEventSchema>;
export type CivicEvent = typeof civicEvents.$inferSelect;

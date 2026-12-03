import { type User, type InsertUser, type UpdateUserPreferences, type Article, type InsertArticle, type Notification, type InsertNotification, type CivicEvent, type InsertCivicEvent, type CivicPosition, type InsertCivicPosition, type IssueReport, type InsertIssueReport, users, articles, notifications, civicEvents, civicPositions, issueReports, savedArticleTags } from "@shared/schema";
import { eq, desc, inArray, gte, and, isNull, or } from "drizzle-orm";
import { randomUUID } from "crypto";
import { db } from "./db";
import { rankPersonalizedArticles } from "./article-personalization";
import { sortNewestFirst } from "@shared/feed-quality";

const hasDatabase = !!process.env.DATABASE_URL;

const FEED_TYPE_KEYWORDS: Record<string, string[]> = {
  "my-representatives": ["representative", "congress", "senator", "legislat", "assembly", "elected official", "politician", "lawmaker"],
  "civic-groups": ["community", "civic", "nonprofit", "coalition", "association", "organization", "volunteer", "advocacy group"],
  "news": [],
  "government": ["government", "agency", "administration", "municipal", "federal", "department", "bureau", "commission", "policy", "regulation", "city hall", "mayor", "governor"],
  "public-meetings": ["meeting", "town hall", "city council", "hearing", "board", "session", "public comment", "committee"],
  "environmental": ["environment", "climate", "sustainability", "pollution", "green", "conservation", "ecological", "emission", "renewable"],
  "business-development": ["economic", "business", "development", "commerce", "employment", "industry", "investment", "jobs", "startup"],
  "advocacy": ["advocacy", "campaign", "ballot", "petition", "initiative", "protest", "rights", "movement", "civil"],
};

function articleMatchesFeedType(article: Article, feedType: string): boolean {
  if (feedType === "news") return true;
  const keywords = FEED_TYPE_KEYWORDS[feedType];
  if (!keywords || keywords.length === 0) return true;
  const searchText = `${article.title} ${article.summary} ${article.source}`.toLowerCase();
  return keywords.some(kw => searchText.includes(kw));
}

function filterByFeedTypes(articles: Article[], feedTypes: string[]): Article[] {
  if (!feedTypes || feedTypes.length === 0) return articles;
  return articles.filter(article =>
    feedTypes.some(ft => articleMatchesFeedType(article, ft))
  );
}

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUserPreferences(id: string, preferences: UpdateUserPreferences): Promise<User | undefined>;
  updateUserReadLater(id: string, articleIds: string[]): Promise<User | undefined>;
  getSavedArticleTags(userId: string): Promise<Record<string, string[]>>;
  setSavedArticleTags(userId: string, articleId: string, tags: string[]): Promise<void>;
  markOnboardingComplete(id: string): Promise<User | undefined>;
  updateFollowedIssues(id: string, issueIds: string[]): Promise<User | undefined>;
  updateAIEnrichedData(id: string, data: Record<string, any>): Promise<User | undefined>;
  
  // Article management
  getArticles(limit?: number): Promise<Article[]>;
  getRecentArticles(limit?: number): Promise<Article[]>;
  getArticlesByIds(ids: string[]): Promise<Article[]>;
  updateCustomSources(id: string, sources: Array<{ name: string; url: string }>): Promise<User | undefined>;
  getPersonalizedArticles(userId: string, limit?: number, sourceNames?: string[], feedTypes?: string[], sourceJurisdictions?: Map<string, string>): Promise<Article[]>;
  createArticle(article: InsertArticle): Promise<Article>;
  
  // Notification management
  createNotification(notification: InsertNotification): Promise<Notification>;
  getNotification(id: string): Promise<Notification | undefined>;
  getUserNotifications(userId: string, limit?: number): Promise<Notification[]>;
  markNotificationRead(id: string, userId: string): Promise<Notification | undefined>;
  markAllNotificationsRead(userId: string): Promise<void>;
  getUnreadNotificationCount(userId: string): Promise<number>;
  
  // Civic events management
  getCivicEvents(): Promise<CivicEvent[]>;
  getCivicEvent(id: string): Promise<CivicEvent | undefined>;
  createCivicEvent(event: InsertCivicEvent): Promise<CivicEvent>;
  deleteCivicEvent(id: string, userId: string): Promise<boolean>;
  setCivicEventShared(id: string, userId: string, shared: boolean, jurisdiction: string | null): Promise<CivicEvent | undefined>;

  // Civic positions management
  createCivicPosition(position: InsertCivicPosition): Promise<CivicPosition>;
  getUserCivicPositions(userId: string): Promise<CivicPosition[]>;
  deleteCivicPosition(id: string, userId: string): Promise<void>;
  updateCivicPosition(id: string, userId: string, data: { issue?: string; stance?: string; priority?: string; reasoning?: string }): Promise<CivicPosition | undefined>;

  // Issue reports management
  createIssueReport(report: InsertIssueReport): Promise<IssueReport>;
  getUserIssueReports(userId: string): Promise<IssueReport[]>;
  deleteIssueReport(id: string, userId: string): Promise<void>;
  updateIssueReportStatus(id: string, userId: string, status: string): Promise<IssueReport | undefined>;
  updateIssueReport(id: string, userId: string, data: { status?: string }): Promise<IssueReport | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    if (!hasDatabase || !db) return [];
    const result = await db.select().from(users);
    return result;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    if (!hasDatabase || !db) {
      throw new Error('Database not available');
    }
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async updateUserPreferences(id: string, preferences: UpdateUserPreferences): Promise<User | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(users)
      .set({ ...preferences, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  async updateUserReadLater(id: string, articleIds: string[]): Promise<User | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(users)
      .set({ readLaterArticles: articleIds, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    if (result[0]) {
      const tags = await this.getSavedArticleTags(id);
      for (const articleId of Object.keys(tags)) {
        if (!articleIds.includes(articleId)) await this.setSavedArticleTags(id, articleId, []);
      }
    }
    return result[0];
  }

  async getSavedArticleTags(userId: string): Promise<Record<string, string[]>> {
    if (!hasDatabase || !db) return {};
    const rows = await db.select().from(savedArticleTags).where(eq(savedArticleTags.userId, userId));
    return Object.fromEntries(rows.map(row => [row.articleId, row.tags]));
  }

  async setSavedArticleTags(userId: string, articleId: string, tags: string[]): Promise<void> {
    if (!hasDatabase || !db) throw new Error("Database not available");
    if (tags.length === 0) {
      await db.delete(savedArticleTags).where(and(eq(savedArticleTags.userId, userId), eq(savedArticleTags.articleId, articleId)));
    } else {
      await db.insert(savedArticleTags).values({ userId, articleId, tags })
        .onConflictDoUpdate({ target: [savedArticleTags.userId, savedArticleTags.articleId], set: { tags } });
    }
  }

  async markOnboardingComplete(id: string): Promise<User | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(users)
      .set({ onboardingComplete: true, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  async getArticles(limit = 20): Promise<Article[]> {
    if (!hasDatabase || !db) return [];
    // Readers' own feeds never reach other readers.
    const result = await db.select().from(articles)
      .where(isNull(articles.customFeedUrl))
      .orderBy(desc(articles.publishedAt))
      .limit(limit);
    return result;
  }

  async getRecentArticles(limit = 50): Promise<Article[]> {
    if (!hasDatabase || !db) return [];
    const result = await db.select().from(articles)
      .where(isNull(articles.customFeedUrl))
      .orderBy(desc(articles.publishedAt))
      .limit(limit);
    return result;
  }

  async getArticlesByIds(ids: string[]): Promise<Article[]> {
    if (!hasDatabase || !db || ids.length === 0) return [];
    const result = await db.select().from(articles)
      .where(inArray(articles.id, ids))
      .orderBy(desc(articles.publishedAt));
    return result;
  }

  async getPersonalizedArticles(userId: string, limit = 20, sourceNames?: string[], feedTypes?: string[], sourceJurisdictions?: Map<string, string>): Promise<Article[]> {
    if (!hasDatabase || !db) return [];
    const user = await this.getUser(userId);
    const own = (user?.customSources ?? []).map(source => source.url);

    // Fetch a large batch to filter in memory: shared stories plus this reader's own feeds.
    const result = await db.select().from(articles)
      .where(own.length ? or(isNull(articles.customFeedUrl), inArray(articles.customFeedUrl, own)) : isNull(articles.customFeedUrl))
      .orderBy(desc(articles.publishedAt))
      .limit(500);
    sourceNames = [...(sourceNames ?? []), ...(user?.customSources ?? []).map(source => source.name)];

    // Explicit feed-type choices filter; profile preferences rank rather than
    // eliminating every story when newsroom and interest matches don't overlap.
    // "Just the latest": every story newest first, nothing filtered or boosted.
    if (user?.feedOrder === "latest") return sortNewestFirst(filterByFeedTypes(result, feedTypes || [])).slice(0, limit);
    return rankPersonalizedArticles(
      filterByFeedTypes(result, feedTypes || []), user, sourceNames, sourceJurisdictions,
    ).slice(0, limit);
  }

  async createArticle(article: InsertArticle): Promise<Article> {
    if (!hasDatabase || !db) {
      throw new Error('Database not available');
    }
    const result = await db.insert(articles).values(article).returning();
    return result[0];
  }

  async updateCustomSources(id: string, sources: Array<{ name: string; url: string }>): Promise<User | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(users).set({ customSources: sources, updatedAt: new Date() }).where(eq(users.id, id)).returning();
    return result[0];
  }

  async updateFollowedIssues(id: string, issueIds: string[]): Promise<User | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(users)
      .set({ followedIssues: issueIds, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  async updateAIEnrichedData(id: string, data: Record<string, any>): Promise<User | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(users)
      .set({ aiEnrichedData: data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    if (!hasDatabase || !db) {
      throw new Error('Database not available');
    }
    const result = await db.insert(notifications).values(notification).returning();
    return result[0];
  }

  async getNotification(id: string): Promise<Notification | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.select().from(notifications).where(eq(notifications.id, id));
    return result[0];
  }

  async getUserNotifications(userId: string, limit = 20): Promise<Notification[]> {
    if (!hasDatabase || !db) return [];
    const result = await db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(notifications.createdAt)
      .limit(limit);
    return result;
  }

  async markNotificationRead(id: string, userId: string): Promise<Notification | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(notifications)
      .set({ read: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning();
    return result[0];
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    if (!hasDatabase || !db) return;
    await db.update(notifications)
      .set({ read: true })
      .where(eq(notifications.userId, userId));
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    if (!hasDatabase || !db) return 0;
    const result = await db.select().from(notifications)
      .where(eq(notifications.userId, userId));
    return result.filter((n: Notification) => !n.read).length;
  }

  async getCivicEvents(): Promise<CivicEvent[]> {
    if (!hasDatabase || !db) return [];
    const result = await db.select().from(civicEvents)
      .orderBy(civicEvents.date);
    return result;
  }

  async getCivicEvent(id: string): Promise<CivicEvent | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.select().from(civicEvents).where(eq(civicEvents.id, id));
    return result[0];
  }

  async createCivicEvent(event: InsertCivicEvent): Promise<CivicEvent> {
    if (!hasDatabase || !db) {
      throw new Error('Database not available');
    }
    const result = await db.insert(civicEvents).values(event).returning();
    return result[0];
  }

  async deleteCivicEvent(id: string, userId: string): Promise<boolean> {
    if (!hasDatabase || !db) return false;
    const deleted = await db.delete(civicEvents)
      .where(and(eq(civicEvents.id, id), eq(civicEvents.createdBy, userId)))
      .returning({ id: civicEvents.id });
    return deleted.length > 0;
  }

  async setCivicEventShared(id: string, userId: string, shared: boolean, jurisdiction: string | null): Promise<CivicEvent | undefined> {
    if (!hasDatabase || !db) return undefined;
    const [updated] = await db.update(civicEvents)
      .set({ shared, jurisdiction })
      .where(and(eq(civicEvents.id, id), eq(civicEvents.createdBy, userId), isNull(civicEvents.sourceId)))
      .returning();
    return updated;
  }

  async createCivicPosition(position: InsertCivicPosition): Promise<CivicPosition> {
    if (!hasDatabase || !db) throw new Error('Database not available');
    const result = await db.insert(civicPositions).values(position).returning();
    return result[0];
  }

  async getUserCivicPositions(userId: string): Promise<CivicPosition[]> {
    if (!hasDatabase || !db) return [];
    return db.select().from(civicPositions)
      .where(eq(civicPositions.userId, userId))
      .orderBy(desc(civicPositions.createdAt));
  }

  async deleteCivicPosition(id: string, userId: string): Promise<void> {
    if (!hasDatabase || !db) return;
    await db.delete(civicPositions)
      .where(and(eq(civicPositions.id, id), eq(civicPositions.userId, userId)));
  }

  async updateCivicPosition(id: string, userId: string, data: { issue?: string; stance?: string; priority?: string; reasoning?: string }): Promise<CivicPosition | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(civicPositions)
      .set(data)
      .where(and(eq(civicPositions.id, id), eq(civicPositions.userId, userId)))
      .returning();
    return result[0];
  }

  async createIssueReport(report: InsertIssueReport): Promise<IssueReport> {
    if (!hasDatabase || !db) throw new Error("Database not available");
    const result = await db.insert(issueReports).values(report).returning();
    return result[0];
  }

  async getUserIssueReports(userId: string): Promise<IssueReport[]> {
    if (!hasDatabase || !db) return [];
    return db.select().from(issueReports)
      .where(eq(issueReports.userId, userId))
      .orderBy(desc(issueReports.createdAt));
  }

  async deleteIssueReport(id: string, userId: string): Promise<void> {
    if (!hasDatabase || !db) return;
    await db.delete(issueReports)
      .where(and(eq(issueReports.id, id), eq(issueReports.userId, userId)));
  }

  async updateIssueReportStatus(id: string, userId: string, status: string): Promise<IssueReport | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(issueReports)
      .set({ status })
      .where(and(eq(issueReports.id, id), eq(issueReports.userId, userId)))
      .returning();
    return result[0];
  }

  async updateIssueReport(id: string, userId: string, data: { status?: string }): Promise<IssueReport | undefined> {
    if (!hasDatabase || !db) return undefined;
    const result = await db.update(issueReports)
      .set(data)
      .where(and(eq(issueReports.id, id), eq(issueReports.userId, userId)))
      .returning();
    return result[0];
  }
}

// Fallback in-memory storage for when database is not available
export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private articles: Map<string, Article> = new Map();
  private savedTags: Map<string, string[]> = new Map();

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      email: insertUser.email || null,
      password: insertUser.password || null,
      name: insertUser.name || null,
      firstName: null,
      lastName: null,
      profileImageUrl: null,
      location: null,
      zipCode: null,
      interests: [],
      sources: [],
      feedTypes: [],
      readLaterArticles: [],
      language: 'en',
      followedIssues: [],
      emailNotifications: false,
      pushNotifications: false,
      reduceMotion: false,
      aiEnrichedData: {},
      onboardingComplete: false,
      streetAddress: null,
      occupation: null,
      partyAffiliation: null,
      voterRegistrationStatus: null,
      voterRegistrationExpiry: null,
      driversLicenseExpiry: null,
      profileEnrichmentDismissed: false,
      aiAssistant: "citizai",
      aboutMe: null,
      feedOrder: "tailored",
      customSources: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserPreferences(id: string, preferences: UpdateUserPreferences): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser: User = { ...user, ...preferences, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async updateUserReadLater(id: string, articleIds: string[]): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, readLaterArticles: articleIds, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    for (const key of Array.from(this.savedTags.keys())) {
      if (key.startsWith(`${id}\0`) && !articleIds.includes(key.slice(id.length + 1))) this.savedTags.delete(key);
    }
    return updatedUser;
  }

  async getSavedArticleTags(userId: string): Promise<Record<string, string[]>> {
    return Object.fromEntries(Array.from(this.savedTags.entries())
      .filter(([key]) => key.startsWith(`${userId}\0`))
      .map(([key, tags]) => [key.slice(userId.length + 1), tags]));
  }

  async setSavedArticleTags(userId: string, articleId: string, tags: string[]): Promise<void> {
    const key = `${userId}\0${articleId}`;
    if (tags.length) this.savedTags.set(key, tags);
    else this.savedTags.delete(key);
  }

  async markOnboardingComplete(id: string): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, onboardingComplete: true, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  private sharedArticles(): Article[] {
    return Array.from(this.articles.values()).filter(article => !article.customFeedUrl);
  }

  async getArticles(limit = 20): Promise<Article[]> {
    return sortNewestFirst(this.sharedArticles()).slice(0, limit);
  }

  async getRecentArticles(limit = 50): Promise<Article[]> {
    return sortNewestFirst(this.sharedArticles()).slice(0, limit);
  }

  async updateCustomSources(id: string, sources: Array<{ name: string; url: string }>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated: User = { ...user, customSources: sources, updatedAt: new Date() };
    this.users.set(id, updated);
    return updated;
  }

  async getArticlesByIds(ids: string[]): Promise<Article[]> {
    return Array.from(this.articles.values()).filter(article => ids.includes(article.id));
  }

  async getPersonalizedArticles(userId: string, limit = 20, sourceNames?: string[], feedTypes?: string[], sourceJurisdictions?: Map<string, string>): Promise<Article[]> {
    const user = await this.getUser(userId);
    const own = new Set((user?.customSources ?? []).map(source => source.url));
    sourceNames = [...(sourceNames ?? []), ...(user?.customSources ?? []).map(source => source.name)];

    const all = filterByFeedTypes(Array.from(this.articles.values())
      .filter(article => !article.customFeedUrl || own.has(article.customFeedUrl)), feedTypes || []);
    if (user?.feedOrder === "latest") return sortNewestFirst(all).slice(0, limit);
    return rankPersonalizedArticles(all, user, sourceNames, sourceJurisdictions).slice(0, limit);
  }

  async createArticle(article: InsertArticle): Promise<Article> {
    const fullArticle: Article = {
      ...article,
      language: article.language || 'en',
      isEvent: article.isEvent || false,
      eventDate: article.eventDate || null,
      matchedInterests: article.matchedInterests || null,
      customFeedUrl: article.customFeedUrl ?? null,
      createdAt: new Date(),
    };
    this.articles.set(article.id, fullArticle);
    return fullArticle;
  }

  private notifications: Map<string, Notification> = new Map();

  async updateFollowedIssues(id: string, issueIds: string[]): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, followedIssues: issueIds, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async updateAIEnrichedData(id: string, data: Record<string, any>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, aiEnrichedData: data, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const id = randomUUID();
    const fullNotification: Notification = {
      ...notification,
      id,
      read: false,
      relatedArticleId: notification.relatedArticleId || null,
      createdAt: new Date(),
    };
    this.notifications.set(id, fullNotification);
    return fullNotification;
  }

  async getNotification(id: string): Promise<Notification | undefined> {
    return this.notifications.get(id);
  }

  async getUserNotifications(userId: string, limit = 20): Promise<Notification[]> {
    return Array.from(this.notifications.values())
      .filter(n => n.userId === userId)
      .slice(0, limit);
  }

  async markNotificationRead(id: string, userId: string): Promise<Notification | undefined> {
    const notification = this.notifications.get(id);
    if (!notification || notification.userId !== userId) return undefined;
    
    const updatedNotification = { ...notification, read: true };
    this.notifications.set(id, updatedNotification);
    return updatedNotification;
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    const notificationsList = Array.from(this.notifications.entries());
    for (const [id, notification] of notificationsList) {
      if (notification.userId === userId) {
        this.notifications.set(id, { ...notification, read: true });
      }
    }
  }

  async getUnreadNotificationCount(userId: string): Promise<number> {
    return Array.from(this.notifications.values())
      .filter(n => n.userId === userId && !n.read).length;
  }

  private civicEventsMap: Map<string, CivicEvent> = new Map();

  async getCivicEvents(): Promise<CivicEvent[]> {
    return Array.from(this.civicEventsMap.values())
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  async getCivicEvent(id: string): Promise<CivicEvent | undefined> {
    return this.civicEventsMap.get(id);
  }

  async createCivicEvent(event: InsertCivicEvent): Promise<CivicEvent> {
    const id = randomUUID();
    const fullEvent: CivicEvent = {
      ...event,
      id,
      description: event.description || null,
      time: event.time || null,
      location: event.location || null,
      url: event.url || null,
      isNational: event.isNational || false,
      jurisdiction: event.jurisdiction ?? null,
      sourceId: event.sourceId ?? null,
      createdBy: event.createdBy || null,
      shared: event.shared ?? false,
      createdAt: new Date(),
    };
    this.civicEventsMap.set(id, fullEvent);
    return fullEvent;
  }

  async deleteCivicEvent(id: string, userId: string): Promise<boolean> {
    if (this.civicEventsMap.get(id)?.createdBy !== userId) return false;
    this.civicEventsMap.delete(id);
    return true;
  }

  async setCivicEventShared(id: string, userId: string, shared: boolean, jurisdiction: string | null): Promise<CivicEvent | undefined> {
    const event = this.civicEventsMap.get(id);
    if (!event || event.createdBy !== userId || event.sourceId) return undefined;
    const updated = { ...event, shared, jurisdiction };
    this.civicEventsMap.set(id, updated);
    return updated;
  }

  private civicPositionsMap: Map<string, CivicPosition> = new Map();

  async createCivicPosition(position: InsertCivicPosition): Promise<CivicPosition> {
    const id = randomUUID();
    const full: CivicPosition = {
      ...position,
      id,
      priority: position.priority ?? "medium",
      reasoning: position.reasoning ?? null,
      createdAt: new Date(),
    };
    this.civicPositionsMap.set(id, full);
    return full;
  }

  async getUserCivicPositions(userId: string): Promise<CivicPosition[]> {
    return Array.from(this.civicPositionsMap.values())
      .filter(p => p.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async deleteCivicPosition(id: string, userId: string): Promise<void> {
    const position = this.civicPositionsMap.get(id);
    if (position && position.userId === userId) {
      this.civicPositionsMap.delete(id);
    }
  }

  async updateCivicPosition(id: string, userId: string, data: { issue?: string; stance?: string; priority?: string; reasoning?: string }): Promise<CivicPosition | undefined> {
    const position = this.civicPositionsMap.get(id);
    if (position && position.userId === userId) {
      const updated = { ...position, ...data };
      this.civicPositionsMap.set(id, updated);
      return updated;
    }
    return undefined;
  }

  private issueReportsMap: Map<string, IssueReport> = new Map();

  async createIssueReport(report: InsertIssueReport): Promise<IssueReport> {
    const id = randomUUID();
    const full: IssueReport = { ...report, id, status: report.status ?? "submitted", location: report.location ?? null, createdAt: new Date() };
    this.issueReportsMap.set(id, full);
    return full;
  }

  async getUserIssueReports(userId: string): Promise<IssueReport[]> {
    return Array.from(this.issueReportsMap.values())
      .filter(r => r.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  }

  async deleteIssueReport(id: string, userId: string): Promise<void> {
    const report = this.issueReportsMap.get(id);
    if (report && report.userId === userId) {
      this.issueReportsMap.delete(id);
    }
  }

  async updateIssueReportStatus(id: string, userId: string, status: string): Promise<IssueReport | undefined> {
    const report = this.issueReportsMap.get(id);
    if (report && report.userId === userId) {
      const updated = { ...report, status };
      this.issueReportsMap.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async updateIssueReport(id: string, userId: string, data: { status?: string }): Promise<IssueReport | undefined> {
    const report = this.issueReportsMap.get(id);
    if (report && report.userId === userId) {
      const updated = { ...report, ...data };
      this.issueReportsMap.set(id, updated);
      return updated;
    }
    return undefined;
  }
}

// Use database storage if available, otherwise fall back to memory storage
export const storage = hasDatabase ? new DatabaseStorage() : new MemStorage();

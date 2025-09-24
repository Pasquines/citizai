import { type User, type InsertUser, type UpdateUserPreferences, type Article, type InsertArticle, users, articles } from "@shared/schema";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "crypto";

// Database connection with fallback
let db: any = null;
let hasDatabase = false;

try {
  if (process.env.DATABASE_URL) {
    const sql = neon(process.env.DATABASE_URL);
    db = drizzle(sql);
    hasDatabase = true;
    console.log('Connected to database successfully');
  } else {
    console.log('No DATABASE_URL found, using in-memory storage');
  }
} catch (error) {
  console.error('Database connection failed:', error);
  hasDatabase = false;
}

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserPreferences(id: string, preferences: UpdateUserPreferences): Promise<User | undefined>;
  updateUserReadLater(id: string, articleIds: string[]): Promise<User | undefined>;
  markOnboardingComplete(id: string): Promise<User | undefined>;
  
  // Article management
  getArticles(limit?: number): Promise<Article[]>;
  getPersonalizedArticles(userId: string, limit?: number): Promise<Article[]>;
  createArticle(article: InsertArticle): Promise<Article>;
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
    return result[0];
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
    const result = await db.select().from(articles)
      .orderBy(articles.publishedAt)
      .limit(limit);
    return result;
  }

  async getPersonalizedArticles(userId: string, limit = 20): Promise<Article[]> {
    if (!hasDatabase || !db) return [];
    const user = await this.getUser(userId);
    if (!user?.interests?.length) {
      return this.getArticles(limit);
    }

    const result = await db.select().from(articles)
      .orderBy(articles.publishedAt)
      .limit(limit);
    
    return result.filter(article => 
      article.matchedInterests?.some(interest => 
        user.interests?.includes(interest)
      )
    );
  }

  async createArticle(article: InsertArticle): Promise<Article> {
    if (!hasDatabase || !db) {
      throw new Error('Database not available');
    }
    const result = await db.insert(articles).values(article).returning();
    return result[0];
  }
}

// Fallback in-memory storage for when database is not available
export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private articles: Map<string, Article> = new Map();

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      location: null,
      interests: [],
      sources: [],
      feedTypes: [],
      readLaterArticles: [],
      onboardingComplete: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserPreferences(id: string, preferences: UpdateUserPreferences): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...preferences, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async updateUserReadLater(id: string, articleIds: string[]): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, readLaterArticles: articleIds, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async markOnboardingComplete(id: string): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, onboardingComplete: true, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getArticles(limit = 20): Promise<Article[]> {
    return Array.from(this.articles.values()).slice(0, limit);
  }

  async getPersonalizedArticles(userId: string, limit = 20): Promise<Article[]> {
    const user = await this.getUser(userId);
    if (!user?.interests?.length) {
      return this.getArticles(limit);
    }

    return Array.from(this.articles.values())
      .filter(article => 
        article.matchedInterests?.some(interest => 
          user.interests?.includes(interest)
        )
      )
      .slice(0, limit);
  }

  async createArticle(article: InsertArticle): Promise<Article> {
    const fullArticle: Article = {
      ...article,
      createdAt: new Date(),
    };
    this.articles.set(article.id, fullArticle);
    return fullArticle;
  }
}

// Use database storage if available, otherwise fall back to memory storage
export const storage = hasDatabase ? new DatabaseStorage() : new MemStorage();

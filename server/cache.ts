/**
 * In-memory cache utility with TTL (time-to-live) support
 * Used for caching expensive API responses like RSS feeds, Google Sheets sources, 
 * AI responses, and legislative status
 */

import { AsyncLocalStorage } from "node:async_hooks";

const legacyAiBypass = new AsyncLocalStorage<boolean>();
export function withoutLegacyAiCache(next: () => void): void {
  legacyAiBypass.run(true, next);
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class Cache {
  private store: Map<string, CacheEntry<any>> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startAutoCleanup();
  }

  /**
   * Get a value from the cache
   * @param key - The cache key
   * @returns The cached value, or undefined if not found or expired
   */
  get<T>(key: string): T | undefined {
    if (legacyAiBypass.getStore()) {
      // Old AI keys sometimes omit language or truncate user text. Do not
      // seed the persistent cache from those entries, or share private drafts.
      this.store.delete(key);
      return undefined;
    }
    const entry = this.store.get(key);
    
    if (!entry) {
      return undefined;
    }

    // Check if entry has expired
    if (entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return undefined;
    }

    return entry.value as T;
  }

  /**
   * Set a value in the cache with optional TTL
   * @param key - The cache key
   * @param value - The value to cache
   * @param ttlMs - Time-to-live in milliseconds (optional, default: no expiration)
   */
  set<T>(key: string, value: T, ttlMs?: number): void {
    if (legacyAiBypass.getStore()) return;
    const expiresAt = ttlMs ? Date.now() + ttlMs : Infinity;
    this.store.set(key, { value, expiresAt });
  }

  /**
   * Check if a key exists in the cache (and hasn't expired)
   * @param key - The cache key
   * @returns true if the key exists and hasn't expired
   */
  has(key: string): boolean {
    const entry = this.store.get(key);
    
    if (!entry) {
      return false;
    }

    // Check if entry has expired
    if (entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return false;
    }

    return true;
  }

  /**
   * Delete a value from the cache
   * @param key - The cache key
   */
  delete(key: string): void {
    this.store.delete(key);
  }

  /**
   * Delete entries containing the exact value object.
   * Used to evict an AI payload when response validation rejects it.
   */
  deleteValue(value: unknown): void {
    const keysToDelete: string[] = [];
    this.store.forEach((entry, key) => {
      if (entry.value === value) {
        keysToDelete.push(key);
      }
    });
    keysToDelete.forEach((key) => this.store.delete(key));
  }

  /**
   * Clear all entries from the cache
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Start automatic cleanup of expired entries
   * Runs every 30 seconds to remove expired entries
   */
  private startAutoCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      let removedCount = 0;
      const keysToDelete: string[] = [];

      this.store.forEach((entry, key) => {
        if (entry.expiresAt < now) {
          keysToDelete.push(key);
          removedCount++;
        }
      });

      keysToDelete.forEach(key => {
        this.store.delete(key);
      });

      if (removedCount > 0) {
        console.debug(`[Cache] Auto-cleanup: removed ${removedCount} expired entries`);
      }
    }, 30 * 1000);
  }

  /**
   * Stop the automatic cleanup interval
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}

// Export singleton cache instance
export const cache = new Cache();

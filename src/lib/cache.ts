/**
 * 简单的进程内 LRU 缓存（带 TTL）
 * 用于缓存用户统计结果，避免每次 mount 都重算
 * - 多用户场景下按 userId 隔离
 * - 数据变更时（增删改）通过 invalidate 失效
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class TTLCache<T> {
  private store = new Map<string, CacheEntry<T>>();
  private ttlMs: number;
  private maxEntries: number;

  constructor(ttlMs: number, maxEntries = 500) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      this.store.delete(key);
      return null;
    }
    return entry.data;
  }

  set(key: string, data: T, customTtlMs?: number): void {
    // 超过容量时清理最早过期的
    if (this.store.size >= this.maxEntries) {
      const firstKey = this.store.keys().next().value;
      if (firstKey) this.store.delete(firstKey);
    }
    this.store.set(key, {
      data,
      expiresAt: Date.now() + (customTtlMs ?? this.ttlMs),
    });
  }

  invalidate(prefix: string): void {
    for (const key of Array.from(this.store.keys())) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }

  clear(): void {
    this.store.clear();
  }
}

// 统计类缓存 5 分钟 TTL（统计数据不需要实时精确）
export const statsCache = new TTLCache<unknown>(5 * 60 * 1000);

// 记录列表/分页缓存 30 秒 TTL（数据变化更频繁）
export const recordsCache = new TTLCache<unknown>(30 * 1000);

/**
 * 失效指定用户的所有相关缓存
 * 在 POST/PUT/DELETE 记录时调用
 */
export function invalidateUserCache(userId: string): void {
  statsCache.invalidate(`stats:${userId}:`);
  recordsCache.invalidate(`records:${userId}:`);
  // 排行榜是全局数据，任何用户提交记录都可能影响排名
  statsCache.invalidate("stats:ranking:");
}

/**
 * 包装一个异步函数，自动走缓存
 * - 缓存命中：直接返回
 * - 缓存未命中：执行 fn 并把结果写入缓存
 * - ttlMs：可选，临时覆盖默认 TTL（毫秒）
 */
export async function cached<T>(
  cache: TTLCache<T>,
  key: string,
  fn: () => Promise<T>,
  ttlMs?: number
): Promise<T> {
  const hit = cache.get(key);
  if (hit !== null) return hit;
  const data = await fn();
  if (ttlMs !== undefined) {
    // 临时 TTL：写入后只在该 TTL 内有效
    cache.set(key, data, ttlMs);
  } else {
    cache.set(key, data);
  }
  return data;
}

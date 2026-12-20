// Where USSD sessions and finished answers live between requests.
// With KV_REST_API_* set: Upstash Redis (free tier). Otherwise memory, which is
// fine on one long-lived server (Railway), locally and in tests.

import { Redis } from "@upstash/redis";

export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  /** Set only if the key is missing. True if this call set it. */
  setIfAbsent(key: string, value: unknown, ttlSeconds: number): Promise<boolean>;
}

export class MemoryStore implements Store {
  private data = new Map<string, { json: string; expires: number }>();

  private live(key: string) {
    const entry = this.data.get(key);
    if (entry && Date.now() > entry.expires) {
      this.data.delete(key);
      return undefined;
    }
    return entry;
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.live(key);
    return entry ? (JSON.parse(entry.json) as T) : null;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.data.set(key, { json: JSON.stringify(value), expires: Date.now() + ttlSeconds * 1000 });
  }

  async setIfAbsent(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
    // Check and set with no await in between, so two callers can't both win.
    if (this.live(key)) return false;
    this.data.set(key, { json: JSON.stringify(value), expires: Date.now() + ttlSeconds * 1000 });
    return true;
  }
}

export class UpstashStore implements Store {
  constructor(private readonly redis: Redis) {}

  async get<T>(key: string): Promise<T | null> {
    return (await this.redis.get<T>(key)) ?? null;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.redis.set(key, value, { ex: ttlSeconds });
  }

  async setIfAbsent(key: string, value: unknown, ttlSeconds: number): Promise<boolean> {
    return (await this.redis.set(key, value, { nx: true, ex: ttlSeconds })) === "OK";
  }
}

const globalForStore = globalThis as unknown as { __tenSecondsStore?: Store };

/** Redis when its settings exist, otherwise one shared in-memory store. */
export function storeFromEnv(): Store {
  if (globalForStore.__tenSecondsStore) return globalForStore.__tenSecondsStore;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  globalForStore.__tenSecondsStore = url && token ? new UpstashStore(new Redis({ url, token })) : new MemoryStore();
  return globalForStore.__tenSecondsStore;
}

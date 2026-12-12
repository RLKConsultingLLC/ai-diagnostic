// =============================================================================
// RLK AI Diagnostic. Shared key-value client
// =============================================================================
// One place that decides where data lives.
//
//   Production            Upstash Redis over REST. Missing credentials throw.
//   Local development     A JSON file at .data/dev-store.json, so local work
//                         never writes test sessions into the production
//                         dataset and still runs when the cloud store is down.
//
// Force either mode with DIAGNOSTIC_STORE=redis or DIAGNOSTIC_STORE=file.
// The file store implements only the commands this app uses.
// =============================================================================

import { Redis } from '@upstash/redis';
import fs from 'node:fs';
import path from 'node:path';

export interface KV {
  get<T = unknown>(key: string): Promise<T | null>;
  set(key: string, value: string): Promise<unknown>;
  del(key: string): Promise<unknown>;
  zadd(key: string, entry: { score: number; member: string }): Promise<unknown>;
  zrem(key: string, member: string): Promise<unknown>;
  zrange(
    key: string,
    min: number,
    max: number,
    opts?: { byScore?: boolean; rev?: boolean; offset?: number; count?: number }
  ): Promise<unknown[]>;
  zcount(key: string, min: number, max: number): Promise<number>;
  scan(cursor: string | number, opts?: { match?: string; count?: number }): Promise<[string, string[]]>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<unknown>;
  ping(): Promise<string>;
}

export type StoreMode = 'redis' | 'file';

function redisCredentials(): { url: string; token: string } | null {
  // Vercel's Upstash integration injects KV_*, and that is the live store.
  // The UPSTASH_* names are the fallback for a database connected by hand.
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL)?.trim();
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN)?.trim();
  return url && token ? { url, token } : null;
}

export function storeMode(): StoreMode {
  const forced = process.env.DIAGNOSTIC_STORE?.trim().toLowerCase();
  if (forced === 'file' || forced === 'redis') return forced;
  if (process.env.NODE_ENV === 'production') return 'redis';
  return 'file';
}

// ---------------------------------------------------------------------------
// File-backed store for local development
// ---------------------------------------------------------------------------

interface FileData {
  strings: Record<string, string>;
  zsets: Record<string, Record<string, number>>;
}

class FileStore implements KV {
  private file = path.join(process.cwd(), '.data', 'dev-store.json');

  private read(): FileData {
    try {
      return JSON.parse(fs.readFileSync(this.file, 'utf8')) as FileData;
    } catch {
      return { strings: {}, zsets: {} };
    }
  }

  private write(data: FileData): void {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, this.file);
  }

  async get<T = unknown>(key: string): Promise<T | null> {
    const value = this.read().strings[key];
    return value === undefined ? null : (value as unknown as T);
  }

  async set(key: string, value: string): Promise<unknown> {
    const data = this.read();
    data.strings[key] = value;
    this.write(data);
    return 'OK';
  }

  async del(key: string): Promise<unknown> {
    const data = this.read();
    delete data.strings[key];
    this.write(data);
    return 1;
  }

  async zadd(key: string, entry: { score: number; member: string }): Promise<unknown> {
    const data = this.read();
    data.zsets[key] = { ...(data.zsets[key] || {}), [entry.member]: entry.score };
    this.write(data);
    return 1;
  }

  async zrem(key: string, member: string): Promise<unknown> {
    const data = this.read();
    if (data.zsets[key]) delete data.zsets[key][member];
    this.write(data);
    return 1;
  }

  async zrange(
    key: string,
    min: number,
    max: number,
    opts: { byScore?: boolean; rev?: boolean; offset?: number; count?: number } = {}
  ): Promise<unknown[]> {
    // With rev the caller passes (max, min), matching Redis semantics.
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    const entries = Object.entries(this.read().zsets[key] || {})
      .filter(([, score]) => score >= lo && score <= hi)
      .sort((a, b) => a[1] - b[1]);
    if (opts.rev) entries.reverse();
    const offset = opts.offset ?? 0;
    const count = opts.count ?? entries.length;
    return entries.slice(offset, offset + count).map(([member]) => member);
  }

  async zcount(key: string, min: number, max: number): Promise<number> {
    return Object.values(this.read().zsets[key] || {}).filter((s) => s >= min && s <= max).length;
  }

  async scan(_cursor: string | number, opts: { match?: string } = {}): Promise<[string, string[]]> {
    const prefix = (opts.match || '*').replace(/\*$/, '');
    return ['0', Object.keys(this.read().strings).filter((k) => k.startsWith(prefix))];
  }

  async incr(key: string): Promise<number> {
    const data = this.read();
    const next = Number(data.strings[key] || 0) + 1;
    data.strings[key] = String(next);
    this.write(data);
    return next;
  }

  async expire(): Promise<unknown> {
    return 1; // the dev file store keeps everything
  }

  async ping(): Promise<string> {
    return 'PONG';
  }
}

// ---------------------------------------------------------------------------
// Key prefix
// ---------------------------------------------------------------------------
// The production database is shared with another app, so every key this app
// touches is namespaced. Callers keep using plain keys ("session:abc"); the
// wrapper adds and strips the prefix. Change it with DIAGNOSTIC_KEY_PREFIX.

export function keyPrefix(): string {
  return process.env.DIAGNOSTIC_KEY_PREFIX ?? 'diag:';
}

function withPrefix(kv: KV, prefix: string): KV {
  if (!prefix) return kv;
  const k = (key: string) => `${prefix}${key}`;
  return {
    get: (key) => kv.get(k(key)),
    set: (key, value) => kv.set(k(key), value),
    del: (key) => kv.del(k(key)),
    zadd: (key, entry) => kv.zadd(k(key), entry),
    zrem: (key, member) => kv.zrem(k(key), member),
    zrange: (key, min, max, opts) => kv.zrange(k(key), min, max, opts),
    zcount: (key, min, max) => kv.zcount(k(key), min, max),
    scan: async (cursor, opts) => {
      const [next, keys] = await kv.scan(cursor, { ...opts, match: k(opts?.match ?? '*') });
      return [String(next), keys.map((key) => key.slice(prefix.length))];
    },
    incr: (key) => kv.incr(k(key)),
    expire: (key, seconds) => kv.expire(k(key), seconds),
    ping: () => kv.ping(),
  };
}

// ---------------------------------------------------------------------------
// Singleton
// ---------------------------------------------------------------------------

let _kv: KV | null = null;

export function getRedis(): KV {
  if (_kv) return _kv;
  if (storeMode() === 'file') {
    _kv = withPrefix(new FileStore(), keyPrefix());
    return _kv;
  }
  const creds = redisCredentials();
  if (!creds) {
    throw new Error(
      'UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL and KV_REST_API_TOKEN) must be set.'
    );
  }
  _kv = withPrefix(new Redis(creds) as unknown as KV, keyPrefix());
  return _kv;
}

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------

const HEARTBEAT_KEY = 'meta:heartbeat';

/**
 * Reads and writes one small key. Used by the health endpoint and by the daily
 * keep-alive job. The write matters: Upstash deletes free databases after 14
 * days without activity, which took this app down in October 2026.
 */
export async function touchStore(): Promise<{ ok: boolean; mode: StoreMode; ms: number; error?: string }> {
  const started = Date.now();
  const mode = storeMode();
  try {
    const kv = getRedis();
    await kv.set(HEARTBEAT_KEY, new Date().toISOString());
    await kv.get(HEARTBEAT_KEY);
    return { ok: true, mode, ms: Date.now() - started };
  } catch (err) {
    return {
      ok: false,
      mode,
      ms: Date.now() - started,
      error: err instanceof Error ? err.name : 'UnknownError',
    };
  }
}

/** True when an error came from the data store being unreachable or unconfigured. */
export function isStoreUnavailable(err: unknown): boolean {
  const text = err instanceof Error ? `${err.name} ${err.message} ${String((err as { cause?: unknown }).cause ?? '')}` : String(err);
  return /ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|fetch failed|must be set|UpstashError|WRONGPASS|NOPERM/i.test(text);
}

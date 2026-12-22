import { LRUCache } from '../cache/lru.ts';
import { findByCode } from '../db/shortUrls.ts';

type CachedLink = {
  longUrl: string;
  expiresAt: number | null; // milliseconds
};

const cache = new LRUCache<string, CachedLink>(10_000);

export async function resolveLink(code: string): Promise<CachedLink | undefined> {
  const cached = cache.get(code);
  if (cached) {
    console.log(`cache hit: ${code}`);
    return cached;
  }

  console.log(`cache miss: ${code}`);
  const row = await findByCode(code);
  if (!row) return undefined;

  const link: CachedLink = {
    longUrl: row.long_url,
    expiresAt: row.expires_at?.getTime() ?? null,
  };
  cache.set(code, link);
  return link;
}
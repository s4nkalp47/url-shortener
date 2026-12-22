import { pool } from '../db/index.ts';

let counts = new Map<string, number>();
let lastFlush: Promise<void> = Promise.resolve();

export function recordClick(code: string, clicks = 1): void {
  counts.set(code, (counts.get(code) ?? 0) + clicks);
}

// Flushes run one at a time, so awaiting this also waits for any earlier flush.
export function flushClicks(): Promise<void> {
  lastFlush = lastFlush.catch(() => {}).then(flushBatch);
  return lastFlush;
}

async function flushBatch(): Promise<void> {
  if (counts.size === 0) return;

  // Swap first, so clicks that arrive during the save go into the new map
  const batch = counts;
  counts = new Map();

  try {
    await saveCounts(batch);
  } catch (err) {
    // Put the clicks back so the next flush retries them
    for (const [code, clicks] of batch) recordClick(code, clicks);
    throw err;
  }
}

async function saveCounts(batch: Map<string, number>): Promise<void> {
  // Every server updates rows in the same order, which avoids deadlocks
  const entries = [...batch].sort(([a], [b]) => (a < b ? -1 : 1));

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const [code, clicks] of entries) {
      await conn.execute(
        'UPDATE short_urls SET used_count = used_count + ? WHERE code = ?',
        [clicks, code],
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

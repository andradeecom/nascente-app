import { apiOrigin } from '@/lib/api-config';
import { apiRequest } from '@/lib/api';
import { useSyncMetaStore } from './sync-meta';
import type { SyncResult } from './types';

const batchSize = 500;
type Cursor = { time: string; id: string };
type Page<R> = { saved: R[]; rows: R[]; cursor: Cursor | null; hasMore: boolean };

export async function syncPages<T, R extends { user_id: string }>(
  name: string,
  owner: string,
  dirty: T[],
  serialize: (item: T) => Record<string, unknown>,
  ack: (item: T, row: R) => void,
  apply: (rows: R[]) => void
): Promise<SyncResult> {
  const key = 'api:' + apiOrigin() + ':' + name;
  const stored = useSyncMetaStore.getState().getLastPulledAt(key, owner);
  let cursor: Cursor | undefined = stored ? JSON.parse(stored) : undefined;
  let pushed = 0,
    pulled = 0;
  try {
    for (;;) {
      const batch = dirty.slice(pushed, pushed + batchSize);
      const changes = batch.map((item) => {
        const change = { ...serialize(item) };
        delete change.user_id;
        return change;
      });
      const page: Page<R> = await apiRequest('/sync/' + name, { owner, body: { changes, cursor } });
      if (page.saved.length !== batch.length || [...page.saved, ...page.rows].some((row) => row.user_id !== owner))
        throw new Error('INVALID_SYNC_RESPONSE');
      batch.forEach((item, index) => ack(item, page.saved[index]));
      pushed += batch.length;
      // Only consume the pull once all pending writes have been acknowledged.
      if (pushed < dirty.length) continue;
      apply(page.rows);
      pulled += page.rows.length;
      if (page.cursor) {
        if (page.hasMore && cursor?.id === page.cursor.id && cursor.time === page.cursor.time)
          throw new Error('STALLED_CURSOR');
        cursor = page.cursor;
        useSyncMetaStore.getState().setLastPulledAt(key, owner, JSON.stringify(cursor));
      }
      if (!page.hasMore) break;
      if (!page.cursor) throw new Error('MISSING_CURSOR');
    }
    return { pushed, pulled, errored: false };
  } catch {
    return { pushed, pulled, errored: true };
  }
}

export async function syncSet<R>(
  name: string,
  owner: string,
  changes: object[],
  merge: (rows: R[]) => void
): Promise<SyncResult> {
  let rows: R[] = [];
  for (let i = 0; i < Math.max(changes.length, 1); i += batchSize) {
    const result = await apiRequest<{ rows: R[] }>('/sync/' + name, {
      owner,
      body: { changes: changes.slice(i, i + batchSize) },
    });
    rows = result.rows;
  }
  merge(rows);
  return { pushed: changes.length, pulled: rows.length, errored: false };
}

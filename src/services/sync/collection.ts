import { apiOrigin } from '@/lib/api-config';
import { syncPages } from './api-sync';
import { supabase } from '@/lib/supabase';
import { useSyncMetaStore } from './sync-meta';
import type { CollectionDescriptor, RemoteRow, SyncableRecord, SyncResult } from './types';

const EPOCH = '1970-01-01T00:00:00Z';
const PUSH_CHUNK = 500;
const PULL_PAGE = 1000;

export async function syncCollection<T extends SyncableRecord>(
  desc: CollectionDescriptor<T>,
  userId: string
): Promise<SyncResult> {
  if (apiOrigin()) {
    const key = (row: RemoteRow) => desc.keyOf(userId, row.book_id, row.chapter, row.verse);
    const dirty = Object.values(desc.store.getByKey()).filter((r) => r.userId === userId && r.dirty);
    return syncPages<T, RemoteRow>(
      desc.name,
      userId,
      dirty,
      desc.toRemote,
      (item, row) => {
        if (key(row) !== desc.keyOf(userId, item.bookId, item.chapter, item.verse)) throw new Error('INVALID_ACK');
        desc.store.markSynced(key(row), item.updatedAt, row.updated_at);
      },
      (rows) =>
        desc.store.applyPulledMany(
          rows
            .filter((row) => !desc.store.getByKey()[key(row)]?.dirty)
            .map((row) => ({
              key: key(row),
              incoming: desc.fromRemote(
                typeof row.sync_time === 'string' ? { ...row, updated_at: row.sync_time } : row
              ),
            }))
        )
    );
  }
  let pushed = 0;
  let pulled = 0;
  let errored = false;

  try {
    pushed = await pushDirty(desc, userId);
  } catch {
    errored = true;
  }

  try {
    pulled = await pullChanges(desc, userId);
  } catch {
    errored = true;
  }

  return { pushed, pulled, errored };
}

async function pushDirty<T extends SyncableRecord>(desc: CollectionDescriptor<T>, userId: string): Promise<number> {
  const dirty = Object.values(desc.store.getByKey()).filter((r) => r.userId === userId && r.dirty);
  if (dirty.length === 0) return 0;

  let pushed = 0;
  for (let i = 0; i < dirty.length; i += PUSH_CHUNK) {
    const batch = dirty.slice(i, i + PUSH_CHUNK);
    const payload = batch.map((r) => desc.toRemote(r));

    const { data, error } = await (supabase.from(desc.table) as ReturnType<typeof supabase.from>)
      .upsert(payload, { onConflict: 'user_id,book_id,chapter,verse' })
      .select('book_id,chapter,verse,updated_at');
    if (error) throw error;

    const serverByKey = new Map<string, string>();
    for (const row of data ?? []) {
      serverByKey.set(`${row.book_id}:${row.chapter}:${row.verse}`, row.updated_at as string);
    }
    for (const r of batch) {
      const serverUpdatedAt = serverByKey.get(`${r.bookId}:${r.chapter}:${r.verse}`);
      if (!serverUpdatedAt) continue;
      desc.store.markSynced(desc.keyOf(userId, r.bookId, r.chapter, r.verse), r.updatedAt, serverUpdatedAt);
    }
    pushed += batch.length;
  }
  return pushed;
}

async function pullChanges<T extends SyncableRecord>(desc: CollectionDescriptor<T>, userId: string): Promise<number> {
  const meta = useSyncMetaStore.getState();
  let since = meta.getLastPulledAt(desc.name, userId) ?? EPOCH;
  let pulled = 0;

  for (;;) {
    const { data, error } = await supabase
      .from(desc.table)
      .select('*')
      .eq('user_id', userId)
      .gt('updated_at', since)
      .order('updated_at', { ascending: true })
      .limit(PULL_PAGE);
    if (error) throw error;

    const rows = (data ?? []) as RemoteRow[];
    if (rows.length === 0) break;

    desc.store.applyPulledMany(
      rows.map((row) => ({
        key: desc.keyOf(userId, row.book_id, row.chapter, row.verse),
        incoming: desc.fromRemote(row),
      }))
    );

    since = rows[rows.length - 1].updated_at;
    useSyncMetaStore.getState().setLastPulledAt(desc.name, userId, since);
    pulled += rows.length;

    if (rows.length < PULL_PAGE) break;
  }
  return pulled;
}

import { syncPages } from './api-sync';
import type { CollectionDescriptor, RemoteRow, SyncableRecord, SyncResult } from './types';

export async function syncCollection<T extends SyncableRecord>(
  desc: CollectionDescriptor<T>,
  userId: string
): Promise<SyncResult> {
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
            incoming: desc.fromRemote(typeof row.sync_time === 'string' ? { ...row, updated_at: row.sync_time } : row),
          }))
      )
  );
}

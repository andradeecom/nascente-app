import type { SyncableRecord } from './types';

function comparableTime(value: string) {
  return value.replace(/\.([0-9]{1,5})Z$/, (_, fraction: string) => '.' + fraction.padEnd(6, '0') + 'Z');
}

export function applyPulledRow<T extends SyncableRecord>(
  byKey: Record<string, T>,
  key: string,
  incoming: T
): Record<string, T> {
  const local = byKey[key];
  // The API cursor preserves six fractional digits, while local edits and acknowledgments have three.
  if (local && comparableTime(local.updatedAt) >= comparableTime(incoming.updatedAt)) return byKey;
  return { ...byKey, [key]: { ...incoming, dirty: false } };
}

export function markRowSynced<T extends SyncableRecord>(
  byKey: Record<string, T>,
  key: string,
  pushedUpdatedAt: string,
  serverUpdatedAt: string
): Record<string, T> {
  const row = byKey[key];
  if (!row) return byKey;
  if (row.updatedAt !== pushedUpdatedAt) return byKey;
  return {
    ...byKey,
    [key]: { ...row, dirty: false, updatedAt: serverUpdatedAt, syncedAt: new Date().toISOString() },
  };
}

export function migrateSyncMeta<T extends SyncableRecord>(byKey: Record<string, T>): Record<string, T> {
  let changed = false;
  const next: Record<string, T> = {};
  for (const [key, row] of Object.entries(byKey)) {
    if (row.updatedAt && row.dirty !== undefined) {
      next[key] = row;
      continue;
    }
    changed = true;
    next[key] = {
      ...row,
      updatedAt: row.updatedAt ?? row.createdAt ?? new Date().toISOString(),
      deletedAt: row.deletedAt ?? null,
      dirty: true,
      syncedAt: row.syncedAt ?? null,
    };
  }
  return changed ? next : byKey;
}

export function softDeleteAllForUser<T extends SyncableRecord>(
  byKey: Record<string, T>,
  userId: string
): Record<string, T> {
  const now = new Date().toISOString();
  let changed = false;
  const next: Record<string, T> = { ...byKey };
  for (const [key, row] of Object.entries(byKey)) {
    if (row.userId !== userId || row.deletedAt) continue;
    next[key] = { ...row, deletedAt: now, updatedAt: now, dirty: true };
    changed = true;
  }
  return changed ? next : byKey;
}

export function hardDeleteAllForUser<T extends SyncableRecord>(
  byKey: Record<string, T>,
  userId: string
): Record<string, T> {
  let changed = false;
  const next: Record<string, T> = {};
  for (const [key, row] of Object.entries(byKey)) {
    if (row.userId === userId) {
      changed = true;
      continue;
    }
    next[key] = row;
  }
  return changed ? next : byKey;
}

export const TOMBSTONE_TTL_DAYS = 90;

export function pruneTombstones<T extends SyncableRecord>(
  byKey: Record<string, T>,
  ttlDays: number = TOMBSTONE_TTL_DAYS
): Record<string, T> {
  const cutoff = Date.now() - ttlDays * 24 * 60 * 60 * 1000;
  let changed = false;
  const next: Record<string, T> = {};
  for (const [key, row] of Object.entries(byKey)) {
    if (row.deletedAt && !row.dirty && new Date(row.deletedAt).getTime() < cutoff) {
      changed = true;
      continue;
    }
    next[key] = row;
  }
  return changed ? next : byKey;
}

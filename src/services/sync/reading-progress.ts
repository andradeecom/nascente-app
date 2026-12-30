import { syncSet } from './api-sync';
import { useReadingProgressStore } from '@/stores/reading-progress';
import type { SyncResult } from './types';

export async function syncReadingProgress(userId: string): Promise<SyncResult> {
  if (useReadingProgressStore.getState().owner !== userId) return { pushed: 0, pulled: 0, errored: true };
  const { readChapters, readDays, mergeRemote } = useReadingProgressStore.getState();
  const changes = [
    ...Object.keys(readChapters).map((value) => ({ kind: 'chapter', value })),
    ...Object.keys(readDays).map((value) => ({ kind: 'day', value })),
  ];
  return syncSet<{ kind: string; value: string }>('reading-progress', userId, changes, (rows) =>
    mergeRemote(
      rows.filter((r) => r.kind === 'chapter').map((r) => r.value),
      rows.filter((r) => r.kind === 'day').map((r) => r.value)
    )
  );
}

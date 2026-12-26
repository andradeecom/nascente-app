import { apiOrigin } from '@/lib/api-config';
import { syncSet } from './api-sync';
import { supabase } from '@/lib/supabase';
import { useReadingProgressStore } from '@/stores/reading-progress';
import type { SyncResult } from './types';

const UPSERT_CHUNK = 500;

export async function syncReadingProgress(userId: string): Promise<SyncResult> {
  if (apiOrigin()) {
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
  let pushed = 0;
  let pulled = 0;
  let errored = false;

  try {
    pushed = await pushProgress(userId);
  } catch {
    errored = true;
  }

  try {
    pulled = await pullProgress(userId);
  } catch {
    errored = true;
  }

  return { pushed, pulled, errored };
}

async function pushProgress(userId: string): Promise<number> {
  const { readChapters, readDays } = useReadingProgressStore.getState();
  const rows = [
    ...Object.keys(readChapters).map((value) => ({ user_id: userId, kind: 'chapter', value })),
    ...Object.keys(readDays).map((value) => ({ user_id: userId, kind: 'day', value })),
  ];
  if (rows.length === 0) return 0;

  let pushed = 0;
  for (let i = 0; i < rows.length; i += UPSERT_CHUNK) {
    const chunk = rows.slice(i, i + UPSERT_CHUNK);
    const { error } = await supabase
      .from('user_reading_progress')
      .upsert(chunk, { onConflict: 'user_id,kind,value', ignoreDuplicates: true });
    if (error) throw error;
    pushed += chunk.length;
  }
  return pushed;
}

async function pullProgress(userId: string): Promise<number> {
  const { data, error } = await supabase.from('user_reading_progress').select('kind,value').eq('user_id', userId);
  if (error) throw error;

  const rows = data ?? [];
  const chapters = rows.filter((r) => r.kind === 'chapter').map((r) => r.value);
  const days = rows.filter((r) => r.kind === 'day').map((r) => r.value);
  useReadingProgressStore.getState().mergeRemote(chapters, days);
  return rows.length;
}

import { apiOrigin } from '@/lib/api-config';
import { apiRequest } from '@/lib/api';
import { syncCollection } from './collection';
import { syncReadingProgress } from './reading-progress';
import { syncPlanCatalog, syncEnrollments, syncPlanCompletions } from './reading-plans';
import { highlightsSync, bookmarksSync, notesSync } from './descriptors';
import { captureError, log } from '@/lib/posthog';
import type { SyncResult } from './types';

let running = false;
let queued = false;
let queuedUserId: string | null = null;

export async function syncAll(userId: string): Promise<SyncResult> {
  if (running) {
    queued = true;
    queuedUserId = userId;
    return { pushed: 0, pulled: 0, errored: false };
  }

  running = true;
  const aggregate: SyncResult = { pushed: 0, pulled: 0, errored: false };
  const safe =
    (collection: string) =>
    (error: unknown): SyncResult => {
      captureError(error, { context: 'sync', collection });
      log.error('sync collection failed', { collection });
      return { pushed: 0, pulled: 0, errored: true };
    };
  try {
    const subscriptionPromise = apiOrigin()
      ? apiRequest<{ tier: string }>('/me/subscription', { owner: userId }).catch(() => null)
      : Promise.resolve({ tier: 'pro' });
    const results = [
      await syncReadingProgress(userId).catch(safe('reading_progress')),
      await syncPlanCatalog(userId).catch(safe('plan_catalog')),
      await syncCollection(highlightsSync, userId).catch(safe('highlights')),
      await syncCollection(bookmarksSync, userId).catch(safe('bookmarks')),
      await syncCollection(notesSync, userId).catch(safe('notes')),
    ];
    const subscription = await subscriptionPromise;
    if (!subscription) aggregate.errored = true;
    if (subscription?.tier === 'pro')
      results.push(
        await syncEnrollments(userId).catch(safe('plan_enrollments')),
        await syncPlanCompletions(userId).catch(safe('plan_completions'))
      );
    for (const result of results) {
      aggregate.pushed += result.pushed;
      aggregate.pulled += result.pulled;
      aggregate.errored = aggregate.errored || result.errored;
    }
  } finally {
    running = false;
  }

  if (queued) {
    queued = false;
    const next = queuedUserId ?? userId;
    queuedUserId = null;
    void syncAll(next);
  }

  return aggregate;
}

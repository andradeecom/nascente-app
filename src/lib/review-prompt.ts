import * as StoreReview from 'expo-store-review';
import { useReviewPromptStore } from '@/stores/review-prompt';

export async function maybeRequestReview(): Promise<void> {
  const { hasRequested, markRequested } = useReviewPromptStore.getState();
  if (hasRequested) return;

  const canAsk = await StoreReview.hasAction();
  if (!canAsk) return;

  markRequested();
  await StoreReview.requestReview();
}

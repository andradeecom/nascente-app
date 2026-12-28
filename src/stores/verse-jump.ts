import { create } from 'zustand';
import type { VerseRef } from '@/data/verses-of-the-day';

// Scroll requests are transient, even when opening the same passage twice.
export const useVerseJump = create<{ request: VerseRef | null; revision: number }>(() => ({
  request: null,
  revision: 0,
}));

export function requestVerseJump(request: VerseRef) {
  useVerseJump.setState(({ revision }) => ({ request, revision: revision + 1 }));
}

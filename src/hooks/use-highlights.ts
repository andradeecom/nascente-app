import { useCallback, useMemo } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useHighlightsStore } from '@/stores/highlights';
import type { Highlight, HighlightColor } from '@/types/study';
import type { TranslationId } from '@/types/bible';

/** All highlights belonging to the signed-in user (empty for guests). */
export function useCurrentUserHighlights(): Highlight[] {
  const userId = useAuthStore((s) => s.user?.id);
  const byKey = useHighlightsStore((s) => s.byKey);
  return useMemo(
    () => (userId ? Object.values(byKey).filter((h) => h.userId === userId && !h.deletedAt) : []),
    [byKey, userId]
  );
}

/** verse → color map for one chapter, for fast lookup while rendering the Reader. */
export function useChapterHighlights(bookId: number, chapter: number): Record<number, HighlightColor> {
  const highlights = useCurrentUserHighlights();
  return useMemo(() => {
    const map: Record<number, HighlightColor> = {};
    for (const h of highlights) {
      if (h.bookId === bookId && h.chapter === chapter) map[h.verse] = h.color;
    }
    return map;
  }, [highlights, bookId, chapter]);
}

/** Add/update or remove a highlight for the current user (no-op for guests). */
export function useHighlightActions(translationId: TranslationId) {
  const userId = useAuthStore((s) => s.user?.id);
  const setHL = useHighlightsStore((s) => s.setHighlight);
  const setHLs = useHighlightsStore((s) => s.setHighlights);
  const removeHL = useHighlightsStore((s) => s.removeHighlight);
  const removeHLs = useHighlightsStore((s) => s.removeHighlights);
  const clearHL = useHighlightsStore((s) => s.clearAllHighlights);

  const setHighlight = useCallback(
    (bookId: number, chapter: number, verse: number, color: HighlightColor) => {
      if (!userId) return;
      setHL({ userId, bookId, chapter, verse, color, translationId });
    },
    [userId, translationId, setHL]
  );

  /** Apply one color to every verse in the range (multi-verse selection). */
  const setHighlightRange = useCallback(
    (bookId: number, chapter: number, verses: number[], color: HighlightColor) => {
      if (!userId) return;
      setHLs(verses.map((verse) => ({ userId, bookId, chapter, verse, color, translationId })));
    },
    [userId, translationId, setHLs]
  );

  const removeHighlight = useCallback(
    (bookId: number, chapter: number, verse: number) => {
      if (!userId) return;
      removeHL(userId, bookId, chapter, verse);
    },
    [userId, removeHL]
  );

  /** Soft-delete the highlight on every verse in the range. */
  const removeHighlightRange = useCallback(
    (bookId: number, chapter: number, verses: number[]) => {
      if (!userId) return;
      removeHLs(userId, bookId, chapter, verses);
    },
    [userId, removeHLs]
  );

  const clearAllHighlights = useCallback(() => {
    if (!userId) return;
    clearHL(userId);
  }, [userId, clearHL]);

  return {
    setHighlight,
    setHighlightRange,
    removeHighlight,
    removeHighlightRange,
    clearAllHighlights,
    canHighlight: userId != null,
  };
}

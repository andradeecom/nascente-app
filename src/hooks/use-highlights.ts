import { useCallback, useMemo } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useHighlightsStore } from '@/stores/highlights';
import type { Highlight, HighlightColor } from '@/types/study';
import type { TranslationId } from '@/types/bible';

export function useCurrentUserHighlights(): Highlight[] {
  const userId = useAuthStore((s) => s.user?.id);
  const byKey = useHighlightsStore((s) => s.byKey);
  return useMemo(
    () => (userId ? Object.values(byKey).filter((h) => h.userId === userId && !h.deletedAt) : []),
    [byKey, userId]
  );
}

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

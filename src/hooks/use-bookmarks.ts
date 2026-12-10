import { useCallback, useMemo } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useBookmarksStore } from '@/stores/bookmarks';
import type { Bookmark } from '@/types/study';
import type { TranslationId } from '@/types/bible';

export function useCurrentUserBookmarks(): Bookmark[] {
  const userId = useAuthStore((s) => s.user?.id);
  const byKey = useBookmarksStore((s) => s.byKey);
  return useMemo(
    () => (userId ? Object.values(byKey).filter((b) => b.userId === userId && !b.deletedAt) : []),
    [byKey, userId]
  );
}

export function useChapterBookmarks(bookId: number, chapter: number): Set<number> {
  const bookmarks = useCurrentUserBookmarks();
  return useMemo(() => {
    const set = new Set<number>();
    for (const b of bookmarks) {
      if (b.bookId === bookId && b.chapter === chapter) set.add(b.verse);
    }
    return set;
  }, [bookmarks, bookId, chapter]);
}

export function useBookmarkActions(translationId: TranslationId) {
  const userId = useAuthStore((s) => s.user?.id);
  const add = useBookmarksStore((s) => s.addBookmark);
  const addMany = useBookmarksStore((s) => s.addBookmarks);
  const remove = useBookmarksStore((s) => s.removeBookmark);
  const removeMany = useBookmarksStore((s) => s.removeBookmarks);
  const clearAll = useBookmarksStore((s) => s.clearAllBookmarks);
  const byKey = useBookmarksStore((s) => s.byKey);

  const isBookmarked = useCallback(
    (bookId: number, chapter: number, verse: number) => {
      if (userId == null) return false;
      const row = byKey[`${userId}:${bookId}:${chapter}:${verse}`];
      return row != null && !row.deletedAt;
    },
    [userId, byKey]
  );

  const toggleBookmark = useCallback(
    (bookId: number, chapter: number, verse: number) => {
      if (!userId) return;
      const row = byKey[`${userId}:${bookId}:${chapter}:${verse}`];
      if (row && !row.deletedAt) {
        remove(userId, bookId, chapter, verse);
      } else {
        add({ userId, bookId, chapter, verse, translationId });
      }
    },
    [userId, translationId, byKey, add, remove]
  );

  const toggleBookmarkRange = useCallback(
    (bookId: number, chapter: number, verses: number[]): boolean | null => {
      if (!userId) return null;
      const allBookmarked = verses.every((verse) => {
        const row = byKey[`${userId}:${bookId}:${chapter}:${verse}`];
        return row != null && !row.deletedAt;
      });
      if (allBookmarked) {
        removeMany(userId, bookId, chapter, verses);
        return false;
      }
      addMany(verses.map((verse) => ({ userId, bookId, chapter, verse, translationId })));
      return true;
    },
    [userId, translationId, byKey, addMany, removeMany]
  );

  const clearAllBookmarks = useCallback(() => {
    if (!userId) return;
    clearAll(userId);
  }, [userId, clearAll]);

  return { toggleBookmark, toggleBookmarkRange, isBookmarked, clearAllBookmarks, canBookmark: userId != null };
}

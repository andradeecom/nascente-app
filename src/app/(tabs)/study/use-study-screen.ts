import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useCurrentUserHighlights, useHighlightActions } from '@/hooks/use-highlights';
import { useCurrentUserBookmarks, useBookmarkActions } from '@/hooks/use-bookmarks';
import { useCurrentUserNotes, useNoteActions } from '@/hooks/use-notes';
import { useSyncOnFocus } from '@/hooks/use-sync';
import { useIsPro, useProGate } from '@/hooks/use-profile';
import { useAuthStore } from '@/stores/auth';
import { useReaderStore } from '@/stores/reader';
import { useTranslate } from '@/i18n';
import { hapticWarning } from '@/lib/haptics';
import { formatRangeReference } from '@/lib/verse-range';
import { capture } from '@/lib/posthog';
import { getBookName, getVerses } from '@/services/bible';
import { syncAll } from '@/services/sync';
import type { Bookmark, Highlight, HighlightColor, Note } from '@/types/study';
import type { TranslationId } from '@/types/bible';

export type StudyFilter = 'all' | 'highlights' | 'notes' | 'bookmarks';

export type ClearableFilter = Exclude<StudyFilter, 'all'>;

export const studyKeys = {
  items: (ids: string[]) => ['study', 'items', ids] as const,
};

export type StudyItem = {
  key: string;
  type: 'highlight' | 'bookmark' | 'note';
  bookId: number;
  chapter: number;
  verse: number;
  verseEnd?: number | null;
  translationId: TranslationId;
  reference: string;
  text: string;
  color?: HighlightColor;
  body?: string;
};

type VerseRef = {
  type: StudyItem['type'];
  bookId: number;
  chapter: number;
  verse: number;
  verseEnd?: number | null;
  translationId: TranslationId;
  color?: HighlightColor;
  body?: string;
};

async function enrichItems(refs: VerseRef[]): Promise<StudyItem[]> {
  const chapters = new Map<string, { translationId: TranslationId; bookId: number; chapter: number }>();
  for (const r of refs) {
    chapters.set(`${r.translationId}:${r.bookId}:${r.chapter}`, {
      translationId: r.translationId,
      bookId: r.bookId,
      chapter: r.chapter,
    });
  }

  const versesByChapter = new Map<string, Record<number, string>>();
  const bookNames = new Map<string, string>();
  for (const c of chapters.values()) {
    const verses = await getVerses(c.translationId, c.bookId, c.chapter);
    versesByChapter.set(
      `${c.translationId}:${c.bookId}:${c.chapter}`,
      Object.fromEntries(verses.map((v) => [v.verse, v.text]))
    );
    const bookKey = `${c.translationId}:${c.bookId}`;
    if (!bookNames.has(bookKey)) bookNames.set(bookKey, await getBookName(c.translationId, c.bookId));
  }

  return refs
    .map((r) => {
      const chapterVerses = versesByChapter.get(`${r.translationId}:${r.bookId}:${r.chapter}`);
      const end = r.verseEnd != null && r.verseEnd > r.verse ? r.verseEnd : null;
      const text =
        end != null
          ? Object.entries(chapterVerses ?? {})
              .filter(([v]) => Number(v) >= r.verse && Number(v) <= end)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([, t]) => t)
              .join(' ')
          : (chapterVerses?.[r.verse] ?? '');
      const bookName = bookNames.get(`${r.translationId}:${r.bookId}`) ?? '';
      return {
        key: `${r.type}:${r.translationId}:${r.bookId}:${r.chapter}:${r.verse}:${end ?? ''}`,
        type: r.type,
        bookId: r.bookId,
        chapter: r.chapter,
        verse: r.verse,
        verseEnd: end,
        translationId: r.translationId,
        reference: formatRangeReference(bookName, r.chapter, { start: r.verse, end: end ?? r.verse }),
        text,
        color: r.color,
        body: r.body,
      };
    })
    .sort((a, b) => a.bookId - b.bookId || a.chapter - b.chapter || a.verse - b.verse);
}

function highlightToRef(h: Highlight): VerseRef {
  return {
    type: 'highlight',
    bookId: h.bookId,
    chapter: h.chapter,
    verse: h.verse,
    translationId: h.translationId,
    color: h.color,
  };
}
function bookmarkToRef(b: Bookmark): VerseRef {
  return { type: 'bookmark', bookId: b.bookId, chapter: b.chapter, verse: b.verse, translationId: b.translationId };
}
function noteToRef(n: Note): VerseRef {
  return {
    type: 'note',
    bookId: n.bookId,
    chapter: n.chapter,
    verse: n.verse,
    verseEnd: n.verseEnd ?? null,
    translationId: n.translationId,
    body: n.body,
  };
}

export default function useStudyScreen() {
  const translate = useTranslate();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isPro = useIsPro();
  const { openPro, requiresAccount } = useProGate();
  const userId = useAuthStore((s) => s.user?.id) ?? null;

  useSyncOnFocus();

  const [filter, setFilter] = useState<StudyFilter>('highlights');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const highlights = useCurrentUserHighlights();
  const bookmarks = useCurrentUserBookmarks();
  const notes = useCurrentUserNotes();

  const translationId = useReaderStore((s) => s.translationId);
  const { clearAllHighlights } = useHighlightActions(translationId);
  const { clearAllBookmarks } = useBookmarkActions(translationId);
  const { clearAllNotes } = useNoteActions(translationId);

  const refs = useMemo(
    () => [...highlights.map(highlightToRef), ...bookmarks.map(bookmarkToRef), ...notes.map(noteToRef)],
    [highlights, bookmarks, notes]
  );

  const ids = useMemo(
    () =>
      refs
        .map(
          (r) =>
            `${r.type}:${r.translationId}:${r.bookId}:${r.chapter}:${r.verse}:${r.verseEnd ?? ''}:${r.color ?? ''}:${r.body ?? ''}`
        )
        .sort(),
    [refs]
  );

  const itemsQuery = useQuery({
    queryKey: studyKeys.items(ids),
    queryFn: () => enrichItems(refs),
    enabled: isAuthenticated,
  });

  const filteredItems = useMemo(() => {
    const all = itemsQuery.data ?? [];
    if (filter === 'all') return all;
    const type = filter === 'highlights' ? 'highlight' : filter === 'bookmarks' ? 'bookmark' : 'note';
    return all.filter((i) => i.type === type);
  }, [itemsQuery.data, filter]);

  const refresh = useCallback(async () => {
    if (userId != null) {
      await syncAll(userId);
    }
    await itemsQuery.refetch();
  }, [userId, itemsQuery]);

  const clearFilter = useMemo<ClearableFilter | null>(() => {
    switch (filter) {
      case 'highlights':
        return highlights.length > 0 ? 'highlights' : null;
      case 'notes':
        return notes.length > 0 ? 'notes' : null;
      case 'bookmarks':
        return bookmarks.length > 0 ? 'bookmarks' : null;
      case 'all':
        return null;
    }
  }, [filter, highlights.length, notes.length, bookmarks.length]);

  const requestClearAll = useCallback(() => setClearConfirmOpen(true), []);
  const cancelClearAll = useCallback(() => setClearConfirmOpen(false), []);

  const confirmClearAll = useCallback(() => {
    hapticWarning();
    if (clearFilter === 'highlights') {
      capture('study_items_cleared', { type: 'highlight', count: highlights.length });
      clearAllHighlights();
    } else if (clearFilter === 'notes') {
      capture('study_items_cleared', { type: 'note', count: notes.length });
      clearAllNotes();
    } else if (clearFilter === 'bookmarks') {
      capture('study_items_cleared', { type: 'bookmark', count: bookmarks.length });
      clearAllBookmarks();
    }
    setClearConfirmOpen(false);
    if (userId != null) void syncAll(userId);
  }, [
    clearFilter,
    clearAllHighlights,
    clearAllNotes,
    clearAllBookmarks,
    userId,
    highlights.length,
    notes.length,
    bookmarks.length,
  ]);

  const handleSignIn = useCallback(() => {
    router.push('/register');
  }, [router]);

  const handleUpgrade = useCallback(() => openPro('study_tab'), [openPro]);

  const handleOpenReader = useCallback(() => {
    router.push('/(tabs)/reader');
  }, [router]);

  const handleOpenItem = useCallback(
    (item: StudyItem) => {
      capture('study_item_opened', { type: item.type });
      const store = useReaderStore.getState();
      if (store.translationId !== item.translationId) store.setTranslation(item.translationId);
      store.setPosition(item.bookId, item.chapter);
      router.push('/(tabs)/reader');
    },
    [router]
  );

  return {
    translate,
    isAuthenticated,
    isPro,
    filter,
    setFilter,
    items: filteredItems,
    isLoading: itemsQuery.isLoading,
    isError: itemsQuery.isError,
    isRefetching: itemsQuery.isRefetching,
    refresh,
    clearFilter,
    clearConfirmOpen,
    requestClearAll,
    cancelClearAll,
    confirmClearAll,
    handleSignIn,
    handleUpgrade,
    proRequiresAccount: requiresAccount,
    handleOpenReader,
    handleOpenItem,
  };
}

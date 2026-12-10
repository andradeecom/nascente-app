import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { bookmarkKey, type Bookmark } from '@/types/study';
import type { TranslationId } from '@/types/bible';
import {
  applyPulledRow,
  markRowSynced,
  migrateSyncMeta,
  pruneTombstones,
  hardDeleteAllForUser,
  softDeleteAllForUser,
} from '@/services/sync/store-helpers';

type BookmarkInput = {
  userId: string;
  bookId: number;
  chapter: number;
  verse: number;
  translationId: TranslationId;
};

type BookmarksState = {
  byKey: Record<string, Bookmark>;
  hasHydrated: boolean;
  addBookmark: (input: BookmarkInput) => void;
  addBookmarks: (inputs: BookmarkInput[]) => void;
  removeBookmark: (userId: string, bookId: number, chapter: number, verse: number) => void;
  removeBookmarks: (userId: string, bookId: number, chapter: number, verses: number[]) => void;
  clearAllBookmarks: (userId: string) => void;
  purgeUser: (userId: string) => void;
  setHasHydrated: (value: boolean) => void;
  applyPulled: (key: string, incoming: Bookmark) => void;
  applyPulledMany: (rows: { key: string; incoming: Bookmark }[]) => void;
  markSynced: (key: string, pushedUpdatedAt: string, serverUpdatedAt: string) => void;
};

export const useBookmarksStore = create<BookmarksState>()(
  persist(
    (set) => ({
      byKey: {},
      hasHydrated: false,
      addBookmark: ({ userId, bookId, chapter, verse, translationId }) =>
        set((state) => {
          const key = bookmarkKey(userId, bookId, chapter, verse);
          const existing = state.byKey[key];
          if (existing && !existing.deletedAt) return state;
          const now = new Date().toISOString();
          const next: Bookmark = {
            userId,
            bookId,
            chapter,
            verse,
            translationId,
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
            deletedAt: null,
            dirty: true,
            syncedAt: existing?.syncedAt ?? null,
          };
          return { byKey: { ...state.byKey, [key]: next } };
        }),
      addBookmarks: (inputs) =>
        set((state) => {
          let byKey = state.byKey;
          const now = new Date().toISOString();
          for (const { userId, bookId, chapter, verse, translationId } of inputs) {
            const key = bookmarkKey(userId, bookId, chapter, verse);
            const existing = byKey[key];
            if (existing && !existing.deletedAt) continue;
            const next: Bookmark = {
              userId,
              bookId,
              chapter,
              verse,
              translationId,
              createdAt: existing?.createdAt ?? now,
              updatedAt: now,
              deletedAt: null,
              dirty: true,
              syncedAt: existing?.syncedAt ?? null,
            };
            byKey = { ...byKey, [key]: next };
          }
          return { byKey };
        }),
      removeBookmark: (userId, bookId, chapter, verse) =>
        set((state) => {
          const key = bookmarkKey(userId, bookId, chapter, verse);
          const existing = state.byKey[key];
          if (!existing || existing.deletedAt) return state;
          const now = new Date().toISOString();
          const next: Bookmark = { ...existing, deletedAt: now, updatedAt: now, dirty: true };
          return { byKey: { ...state.byKey, [key]: next } };
        }),
      removeBookmarks: (userId, bookId, chapter, verses) =>
        set((state) => {
          let byKey = state.byKey;
          const now = new Date().toISOString();
          for (const verse of verses) {
            const key = bookmarkKey(userId, bookId, chapter, verse);
            const existing = byKey[key];
            if (!existing || existing.deletedAt) continue;
            byKey = { ...byKey, [key]: { ...existing, deletedAt: now, updatedAt: now, dirty: true } };
          }
          return { byKey };
        }),
      clearAllBookmarks: (userId) => set((state) => ({ byKey: softDeleteAllForUser(state.byKey, userId) })),
      purgeUser: (userId) => set((state) => ({ byKey: hardDeleteAllForUser(state.byKey, userId) })),
      setHasHydrated: (value) => set({ hasHydrated: value }),
      applyPulled: (key, incoming) => set((state) => ({ byKey: applyPulledRow(state.byKey, key, incoming) })),
      applyPulledMany: (rows) =>
        set((state) => {
          let byKey = state.byKey;
          for (const { key, incoming } of rows) byKey = applyPulledRow(byKey, key, incoming);
          return { byKey };
        }),
      markSynced: (key, pushedUpdatedAt, serverUpdatedAt) =>
        set((state) => ({ byKey: markRowSynced(state.byKey, key, pushedUpdatedAt, serverUpdatedAt) })),
    }),
    {
      name: 'nascente-bookmarks',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ byKey }) => ({ byKey }),
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return;
        state.byKey = pruneTombstones(migrateSyncMeta(state.byKey));
        state.setHasHydrated(true);
      },
    }
  )
);

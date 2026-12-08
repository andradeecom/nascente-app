import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { highlightKey, type Highlight, type HighlightColor } from '@/types/study';
import type { TranslationId } from '@/types/bible';

import {
  applyPulledRow,
  markRowSynced,
  migrateSyncMeta,
  pruneTombstones,
  hardDeleteAllForUser,
  softDeleteAllForUser,
} from '@/services/sync/store-helpers';

type HighlightInput = {
  userId: string;
  bookId: number;
  chapter: number;
  verse: number;
  color: HighlightColor;
  translationId: TranslationId;
};

type HighlightsState = {
  byKey: Record<string, Highlight>;
  hasHydrated: boolean;
  setHighlight: (input: HighlightInput) => void;
  /** Batch variant for multi-verse selections — one `set` for the whole range. */
  setHighlights: (inputs: HighlightInput[]) => void;
  removeHighlight: (userId: string, bookId: number, chapter: number, verse: number) => void;
  /** Batch soft-delete for multi-verse selections — one `set` for the whole range. */
  removeHighlights: (userId: string, bookId: number, chapter: number, verses: number[]) => void;
  /** Soft-delete every highlight for the user (bulk tombstone; the delete syncs). */
  clearAllHighlights: (userId: string) => void;
  /** Hard-remove every row for the user (tombstones included) — account deletion only. */
  purgeUser: (userId: string) => void;
  setHasHydrated: (value: boolean) => void;
  // Sync engine seams (src/services/sync). Never set `dirty`.
  applyPulled: (key: string, incoming: Highlight) => void;
  applyPulledMany: (rows: { key: string; incoming: Highlight }[]) => void;
  markSynced: (key: string, pushedUpdatedAt: string, serverUpdatedAt: string) => void;
};

export const useHighlightsStore = create<HighlightsState>()(
  persist(
    (set) => ({
      byKey: {},
      hasHydrated: false,
      setHighlight: ({ userId, bookId, chapter, verse, color, translationId }) =>
        set((state) => {
          const key = highlightKey(userId, bookId, chapter, verse);
          const existing = state.byKey[key];
          const now = new Date().toISOString();
          const next: Highlight = {
            userId,
            bookId,
            chapter,
            verse,
            color,
            translationId,
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
            deletedAt: null, // writing un-tombstones
            dirty: true,
            syncedAt: existing?.syncedAt ?? null,
          };
          return { byKey: { ...state.byKey, [key]: next } };
        }),
      setHighlights: (inputs) =>
        set((state) => {
          let byKey = state.byKey;
          const now = new Date().toISOString();
          for (const { userId, bookId, chapter, verse, color, translationId } of inputs) {
            const key = highlightKey(userId, bookId, chapter, verse);
            const existing = byKey[key];
            const next: Highlight = {
              userId,
              bookId,
              chapter,
              verse,
              color,
              translationId,
              createdAt: existing?.createdAt ?? now,
              updatedAt: now,
              deletedAt: null, // writing un-tombstones
              dirty: true,
              syncedAt: existing?.syncedAt ?? null,
            };
            byKey = { ...byKey, [key]: next };
          }
          return { byKey };
        }),
      removeHighlight: (userId, bookId, chapter, verse) =>
        set((state) => {
          const key = highlightKey(userId, bookId, chapter, verse);
          const existing = state.byKey[key];
          if (!existing || existing.deletedAt) return state; // already gone/tombstoned
          const now = new Date().toISOString();
          // Soft delete: keep the row as a tombstone so the delete syncs across devices.
          const next: Highlight = { ...existing, deletedAt: now, updatedAt: now, dirty: true };
          return { byKey: { ...state.byKey, [key]: next } };
        }),
      removeHighlights: (userId, bookId, chapter, verses) =>
        set((state) => {
          let byKey = state.byKey;
          const now = new Date().toISOString();
          for (const verse of verses) {
            const key = highlightKey(userId, bookId, chapter, verse);
            const existing = byKey[key];
            if (!existing || existing.deletedAt) continue;
            // Soft delete: keep the row as a tombstone so the delete syncs.
            byKey = { ...byKey, [key]: { ...existing, deletedAt: now, updatedAt: now, dirty: true } };
          }
          return { byKey };
        }),
      clearAllHighlights: (userId) => set((state) => ({ byKey: softDeleteAllForUser(state.byKey, userId) })),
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
      name: 'nascente-highlights',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ byKey }) => ({ byKey }),
      onRehydrateStorage: () => (state, error) => {
        if (error || !state) return;
        // Backfill sync metadata on legacy rows so the existing local corpus
        // uploads on first sync, then drop long-propagated tombstones (mirrors
        // the server purge cron). See src/services/sync/store-helpers.
        state.byKey = pruneTombstones(migrateSyncMeta(state.byKey));
        state.setHasHydrated(true);
      },
    }
  )
);

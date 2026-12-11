import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { noteKey, type Note } from '@/types/study';
import type { TranslationId } from '@/types/bible';
import {
  applyPulledRow,
  markRowSynced,
  migrateSyncMeta,
  pruneTombstones,
  hardDeleteAllForUser,
  softDeleteAllForUser,
} from '@/services/sync/store-helpers';

type NoteInput = {
  userId: string;
  bookId: number;
  chapter: number;
  verse: number;
  verseEnd?: number | null;
  body: string;
  translationId: TranslationId;
};

type NotesState = {
  byKey: Record<string, Note>;
  hasHydrated: boolean;
  setNote: (input: NoteInput) => void;
  removeNote: (userId: string, bookId: number, chapter: number, verse: number) => void;
  clearAllNotes: (userId: string) => void;
  purgeUser: (userId: string) => void;
  setHasHydrated: (value: boolean) => void;
  applyPulled: (key: string, incoming: Note) => void;
  applyPulledMany: (rows: { key: string; incoming: Note }[]) => void;
  markSynced: (key: string, pushedUpdatedAt: string, serverUpdatedAt: string) => void;
};

export const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      byKey: {},
      hasHydrated: false,
      setNote: ({ userId, bookId, chapter, verse, verseEnd, body, translationId }) =>
        set((state) => {
          const key = noteKey(userId, bookId, chapter, verse);
          const existing = state.byKey[key];
          const now = new Date().toISOString();
          const next: Note = {
            userId,
            bookId,
            chapter,
            verse,
            verseEnd: verseEnd ?? null,
            body,
            translationId,
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
            deletedAt: null,
            dirty: true,
            syncedAt: existing?.syncedAt ?? null,
          };
          return { byKey: { ...state.byKey, [key]: next } };
        }),
      removeNote: (userId, bookId, chapter, verse) =>
        set((state) => {
          const key = noteKey(userId, bookId, chapter, verse);
          const existing = state.byKey[key];
          if (!existing || existing.deletedAt) return state;
          const now = new Date().toISOString();
          const next: Note = { ...existing, deletedAt: now, updatedAt: now, dirty: true };
          return { byKey: { ...state.byKey, [key]: next } };
        }),
      clearAllNotes: (userId) => set((state) => ({ byKey: softDeleteAllForUser(state.byKey, userId) })),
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
      name: 'nascente-notes',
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

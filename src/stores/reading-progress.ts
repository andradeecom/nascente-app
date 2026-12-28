import { apiOrigin } from '@/lib/api-config';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { readingStorage } from '@/stores/reading-storage';

function chapterKey(bookId: number, chapter: number): string {
  return `${bookId}:${chapter}`;
}

function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

type Progress = { readChapters: Record<string, true>; readDays: Record<string, true> };
type ReadingProgressState = {
  owner: string | null;
  saved: Record<string, Progress>;
  switchOwner: (owner: string | null, discard?: boolean) => void;
  readChapters: Record<string, true>;
  readDays: Record<string, true>;
  hasHydrated: boolean;
  markChapterRead: (bookId: number, chapter: number) => void;
  setHasHydrated: (value: boolean) => void;
  mergeRemote: (chapters: string[], days: string[]) => void;
};

export const useReadingProgressStore = create<ReadingProgressState>()(
  persist(
    (set, get) => ({
      owner: null,
      saved: {},
      switchOwner: (owner, discard = false) =>
        set((state) => {
          if (state.owner === owner) return state;
          const saved = { ...state.saved };
          if (state.owner && !discard)
            saved[state.owner] = { readChapters: state.readChapters, readDays: state.readDays };
          const previous = owner ? saved[owner] : undefined;
          if (owner) delete saved[owner];
          // New guest readings join the next signed-in account once.
          const guest = state.owner === null ? state : undefined;
          return {
            owner,
            saved,
            readChapters: { ...previous?.readChapters, ...guest?.readChapters },
            readDays: { ...previous?.readDays, ...guest?.readDays },
          };
        }),
      readChapters: {},
      readDays: {},
      hasHydrated: false,
      markChapterRead: (bookId, chapter) => {
        const key = chapterKey(bookId, chapter);
        const today = dayKey(new Date());
        const { readChapters, readDays } = get();
        if (readChapters[key] && readDays[today]) return;
        set({
          readChapters: readChapters[key] ? readChapters : { ...readChapters, [key]: true },
          readDays: readDays[today] ? readDays : { ...readDays, [today]: true },
        });
      },
      setHasHydrated: (value) => set({ hasHydrated: value }),
      mergeRemote: (chapters, days) => {
        const { readChapters, readDays } = get();
        let nextChapters = readChapters;
        let chaptersChanged = false;
        for (const c of chapters) {
          if (!nextChapters[c]) {
            if (!chaptersChanged) nextChapters = { ...nextChapters };
            nextChapters[c] = true;
            chaptersChanged = true;
          }
        }
        let nextDays = readDays;
        let daysChanged = false;
        for (const d of days) {
          if (!nextDays[d]) {
            if (!daysChanged) nextDays = { ...nextDays };
            nextDays[d] = true;
            daysChanged = true;
          }
        }
        if (!chaptersChanged && !daysChanged) return;
        set({ readChapters: nextChapters, readDays: nextDays });
      },
    }),
    {
      name: apiOrigin() ? 'nascente-reading-progress:' + apiOrigin() : 'nascente-reading-progress',
      storage: createJSONStorage(() => readingStorage('progress')),
      partialize: ({ readChapters, readDays, owner, saved }) => ({ readChapters, readDays, owner, saved }),
      onRehydrateStorage: () => (state, error) => {
        if (!error) state?.setHasHydrated(true);
      },
    }
  )
);

export function computeStreak(readDays: Record<string, true>): number {
  const has = (d: Date) => readDays[dayKey(d)] === true;

  const cursor = new Date();
  if (!has(cursor)) {
    cursor.setDate(cursor.getDate() - 1);
    if (!has(cursor)) return 0;
  }

  let streak = 0;
  while (has(cursor)) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

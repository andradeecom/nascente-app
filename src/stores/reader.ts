import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { readingStorage } from '@/stores/reading-storage';
import { type TranslationId, defaultTranslationForLocale } from '@/types/bible';

export const FONT_SIZE_OPTIONS = ['small', 'medium', 'large', 'xl'] as const;
export type ReaderFontSize = (typeof FONT_SIZE_OPTIONS)[number];

type ReaderState = {
  translationId: TranslationId;
  bookId: number;
  chapter: number;
  fontSize: ReaderFontSize;
  setTranslation: (id: TranslationId, options?: { keepPosition?: boolean }) => void;
  setBook: (bookId: number) => void;
  setChapter: (chapter: number) => void;
  setPosition: (bookId: number, chapter: number) => void;
  setFontSize: (size: ReaderFontSize) => void;
};

export const useReaderStore = create<ReaderState>()(
  persist(
    (set) => ({
      translationId: defaultTranslationForLocale('pt'),
      bookId: 1,
      chapter: 1,
      fontSize: 'medium' as ReaderFontSize,

      setTranslation: (translationId, options) =>
        set(options?.keepPosition ? { translationId } : { translationId, bookId: 1, chapter: 1 }),
      setBook: (bookId: number) => set({ bookId, chapter: 1 }),
      setChapter: (chapter: number) => set({ chapter }),
      setPosition: (bookId: number, chapter: number) => set({ bookId, chapter }),
      setFontSize: (fontSize: ReaderFontSize) => set({ fontSize }),
    }),
    {
      name: 'nascente-reader',
      storage: createJSONStorage(() => readingStorage('reader')),
    }
  )
);

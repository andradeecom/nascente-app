import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { readingStorage } from '@/stores/reading-storage';
import { type TranslationId, defaultTranslationForLocale } from '@/types/bible';

export const FONT_SIZE_OPTIONS = ['small', 'medium', 'large', 'xl'] as const;
export const READER_FONT_OPTIONS = ['editorial', 'ui'] as const;
export type ReaderFont = (typeof READER_FONT_OPTIONS)[number];
export type ReaderFontSize = (typeof FONT_SIZE_OPTIONS)[number];

type ReaderState = {
  translationId: TranslationId;
  bookId: number;
  chapter: number;
  fontSize: ReaderFontSize;
  font: ReaderFont;
  setTranslation: (id: TranslationId, options?: { keepPosition?: boolean }) => void;
  setBook: (bookId: number) => void;
  setChapter: (chapter: number) => void;
  setPosition: (bookId: number, chapter: number) => void;
  setFontSize: (size: ReaderFontSize) => void;
  setFont: (font: ReaderFont) => void;
};

export const useReaderStore = create<ReaderState>()(
  persist(
    (set) => ({
      translationId: defaultTranslationForLocale('pt'),
      bookId: 1,
      chapter: 1,
      fontSize: 'medium' as ReaderFontSize,
      font: 'editorial' as ReaderFont,

      setTranslation: (translationId, options) =>
        set(options?.keepPosition ? { translationId } : { translationId, bookId: 1, chapter: 1 }),
      setBook: (bookId: number) => set({ bookId, chapter: 1 }),
      setChapter: (chapter: number) => set({ chapter }),
      setPosition: (bookId: number, chapter: number) => set({ bookId, chapter }),
      setFontSize: (fontSize: ReaderFontSize) => set({ fontSize }),
      setFont: (font: ReaderFont) => set({ font }),
    }),
    {
      name: 'nascente-reader',
      storage: createJSONStorage(() => readingStorage('reader')),
      merge: (persisted, current) => {
        const saved = persisted as Partial<ReaderState> | undefined;
        const font = saved?.font === 'ui' || (saved?.font as string) === 'sans' ? 'ui' : 'editorial';
        return { ...current, ...saved, font };
      },
    }
  )
);

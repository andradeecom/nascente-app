import type { TranslationId } from '@/types/bible';

export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink', 'purple', 'orange'] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export type SyncMeta = {
  updatedAt: string;
  deletedAt?: string | null;
  dirty?: boolean;
  syncedAt?: string | null;
};

export type Highlight = {
  userId: string;
  bookId: number;
  chapter: number;
  verse: number;
  color: HighlightColor;
  translationId: TranslationId;
  createdAt: string;
} & SyncMeta;

export function highlightKey(userId: string, bookId: number, chapter: number, verse: number): string {
  return `${userId}:${bookId}:${chapter}:${verse}`;
}

export type Bookmark = {
  userId: string;
  bookId: number;
  chapter: number;
  verse: number;
  translationId: TranslationId;
  createdAt: string;
} & SyncMeta;

export function bookmarkKey(userId: string, bookId: number, chapter: number, verse: number): string {
  return `${userId}:${bookId}:${chapter}:${verse}`;
}

export type Note = {
  userId: string;
  bookId: number;
  chapter: number;
  verse: number;
  verseEnd?: number | null;
  body: string;
  translationId: TranslationId;
  createdAt: string;
} & SyncMeta;

export function noteKey(userId: string, bookId: number, chapter: number, verse: number): string {
  return `${userId}:${bookId}:${chapter}:${verse}`;
}

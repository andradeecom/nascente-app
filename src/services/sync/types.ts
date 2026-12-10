import type { TranslationId } from '@/types/bible';

export type SyncableRecord = {
  userId: string;
  bookId: number;
  chapter: number;
  verse: number;
  translationId: TranslationId;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  dirty?: boolean;
  syncedAt?: string | null;
};

export type RemoteRow = {
  user_id: string;
  book_id: number;
  chapter: number;
  verse: number;
  translation: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
} & Record<string, unknown>;

export type CollectionStore<T extends SyncableRecord> = {
  getByKey: () => Record<string, T>;
  applyPulledMany: (rows: { key: string; incoming: T }[]) => void;
  markSynced: (key: string, pushedUpdatedAt: string, serverUpdatedAt: string) => void;
};

export type CollectionDescriptor<T extends SyncableRecord> = {
  name: 'highlights' | 'bookmarks' | 'notes';
  table: 'highlights' | 'notes' | 'bookmarks';
  keyOf: (userId: string, bookId: number, chapter: number, verse: number) => string;
  store: CollectionStore<T>;
  toRemote: (record: T) => Record<string, unknown>;
  fromRemote: (row: RemoteRow) => T;
};

export type SyncResult = { pushed: number; pulled: number; errored: boolean };

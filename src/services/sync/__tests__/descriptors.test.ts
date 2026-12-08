import { notesSync } from '../descriptors';
import { useHighlightsStore } from '@/stores/highlights';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useNotesStore } from '@/stores/notes';
import type { RemoteRow } from '../types';
import type { Note } from '@/types/study';

// The stores persist through AsyncStorage; in the node project it's mocked
// in-memory (persist writes are fire-and-forget anyway).
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async () => null),
    setItem: jest.fn(async () => {}),
    removeItem: jest.fn(async () => {}),
  },
}));

const note: Note = {
  userId: 'u1',
  bookId: 43,
  chapter: 3,
  verse: 16,
  verseEnd: 18,
  body: 'range note',
  translationId: 'KJV',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const row: RemoteRow = {
  user_id: 'u1',
  book_id: 43,
  chapter: 3,
  verse: 16,
  verse_end: 18,
  body: 'range note',
  translation: 'KJV',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  deleted_at: null,
};

describe('notesSync verse_end mapping', () => {
  it('toRemote writes verse_end (null for single-verse notes)', () => {
    expect(notesSync.toRemote(note)).toMatchObject({ verse: 16, verse_end: 18 });
    expect(notesSync.toRemote({ ...note, verseEnd: null })).toMatchObject({ verse_end: null });
    expect(notesSync.toRemote({ ...note, verseEnd: undefined })).toMatchObject({ verse_end: null });
  });

  it('fromRemote reads verse_end (null/absent = single verse)', () => {
    expect(notesSync.fromRemote(row)).toMatchObject({ verse: 16, verseEnd: 18 });
    expect(notesSync.fromRemote({ ...row, verse_end: null })).toMatchObject({ verseEnd: null });
    // Rows from an older server shape (no column) map to null, not undefined.
    const { verse_end: _omit, ...legacy } = row;
    expect(notesSync.fromRemote(legacy)).toMatchObject({ verseEnd: null });
  });
});

describe('batch study-store actions', () => {
  const input = (verse: number) => ({
    userId: 'u1',
    bookId: 1,
    chapter: 1,
    verse,
    translationId: 'KJV' as const,
  });

  beforeEach(() => {
    useHighlightsStore.setState({ byKey: {} });
    useBookmarksStore.setState({ byKey: {} });
    useNotesStore.setState({ byKey: {} });
  });

  it('setHighlights writes one row per verse in a single action', () => {
    useHighlightsStore
      .getState()
      .setHighlights([2, 3, 4].map((verse) => ({ ...input(verse), color: 'yellow' as const })));
    const byKey = useHighlightsStore.getState().byKey;
    expect(Object.keys(byKey)).toHaveLength(3);
    expect(byKey['u1:1:1:3']).toMatchObject({ verse: 3, color: 'yellow', dirty: true });
  });

  it('removeHighlights tombstones only live rows in the range', () => {
    const store = useHighlightsStore.getState();
    store.setHighlights([2, 3].map((verse) => ({ ...input(verse), color: 'pink' as const })));
    store.removeHighlights('u1', 1, 1, [2, 3, 9]); // 9 never existed — skipped, not tombstoned
    const byKey = useHighlightsStore.getState().byKey;
    expect(byKey['u1:1:1:2']?.deletedAt).toBeTruthy();
    expect(byKey['u1:1:1:3']?.deletedAt).toBeTruthy();
    expect(byKey['u1:1:1:9']).toBeUndefined();
  });

  it('addBookmarks is idempotent on live rows and revives tombstones', () => {
    const store = useBookmarksStore.getState();
    store.addBookmarks([input(2), input(3)]);
    const created = useBookmarksStore.getState().byKey['u1:1:1:2']?.updatedAt;
    store.removeBookmarks('u1', 1, 1, [3]);
    store.addBookmarks([input(2), input(3)]);
    const byKey = useBookmarksStore.getState().byKey;
    // 2 was live already — untouched; 3 was tombstoned — revived live.
    expect(byKey['u1:1:1:2']?.updatedAt).toBe(created);
    expect(byKey['u1:1:1:3']?.deletedAt).toBeNull();
  });

  it('notes store persists verseEnd through setNote', () => {
    const store = useNotesStore.getState();
    store.setNote({ ...input(16), verseEnd: 18, body: 'range note' });
    expect(useNotesStore.getState().byKey['u1:1:1:16']).toMatchObject({ verseEnd: 18 });
    store.setNote({ ...input(20), body: 'single verse note' });
    expect(useNotesStore.getState().byKey['u1:1:1:20']).toMatchObject({ verseEnd: null });
  });
});

import { bindSession } from '@/lib/api';
import { useNotesStore } from '@/stores/notes';
import { notesSync } from '../descriptors';
import { syncCollection } from '../collection';
import { useSyncMetaStore } from '../sync-meta';
import { syncReadingProgress } from '../reading-progress';
import { useReadingProgressStore } from '@/stores/reading-progress';
import { syncEnrollments, syncPlanCompletions, syncPlanCatalog } from '../reading-plans';
import { usePlanEnrollmentsStore } from '@/stores/plan-enrollments';
import { usePlanCompletionsStore } from '@/stores/plan-completions';
import { usePlanCatalogStore } from '@/stores/plan-catalog';
jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: async () => null, setItem: async () => {} }));
const note = {
  userId: 'a',
  bookId: 43,
  chapter: 3,
  verse: 16,
  body: 'pending',
  translationId: 'KJV' as const,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  dirty: true,
};
const key = notesSync.keyOf('a', 43, 3, 16);
beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  bindSession({ id: 'a', cookie: 'session=a' });
  useNotesStore.setState({ byKey: { [key]: note, other: { ...note, userId: 'b' } } });
  useSyncMetaStore.setState({ lastPulledAt: {} });
});
afterEach(() => {
  bindSession(null);
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});
it('retries only the current owner’s pending writes and resumes with the exact server cursor', async () => {
  const cursor = { id: 'row', time: '2026-01-02T00:00:00.123456Z' };
  const saved = { ...notesSync.toRemote(note), updated_at: cursor.time };
  const send = jest
    .spyOn(globalThis, 'fetch')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(Response.json({ saved: [saved], rows: [saved], cursor, hasMore: true }))
    .mockResolvedValueOnce(Response.json({ saved: [], rows: [], cursor, hasMore: false }));
  expect((await syncCollection(notesSync, 'a')).errored).toBe(true);
  expect(useNotesStore.getState().byKey[key].dirty).toBe(true);
  expect((await syncCollection(notesSync, 'a')).errored).toBe(false);
  const bodies = send.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
  expect(bodies[1].changes).toHaveLength(1);
  expect(bodies[1].changes[0]).not.toHaveProperty('user_id');
  expect(bodies[2]).toEqual({ changes: [], cursor });
  expect(useNotesStore.getState().byKey[key].dirty).toBe(false);
  expect(useNotesStore.getState().byKey.other.dirty).toBe(true);
});
it('preserves edits made while an earlier version was uploading', async () => {
  const old = { ...notesSync.toRemote(note), updated_at: '2026-03-01T00:00:00Z' };
  jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    useNotesStore.setState({ byKey: { [key]: { ...note, body: 'new', updatedAt: '2026-02-01T00:00:00Z' } } });
    return Response.json({ saved: [old], rows: [old], hasMore: false, cursor: null });
  });
  expect((await syncCollection(notesSync, 'a')).errored).toBe(false);
  expect(useNotesStore.getState().byKey[key]).toMatchObject({ body: 'new', dirty: true });
});
jest.mock('expo-crypto', () => ({ randomUUID: () => 'local' }));
it('combines local chapters with remote progress', async () => {
  useReadingProgressStore.setState({ owner: 'a', readChapters: { '1:1': true }, readDays: {} });
  const send = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ rows: [{ kind: 'chapter', value: '2:1' }] }));
  await syncReadingProgress('a');
  expect(JSON.parse(String(send.mock.calls[0][1]?.body))).toEqual({ changes: [{ kind: 'chapter', value: '1:1' }] });
  expect(useReadingProgressStore.getState().readChapters).toEqual({ '1:1': true, '2:1': true });
});
it('loads plan days and sends offline completions under the enrollment ID assigned by the API', async () => {
  const plan = { id: 'p', total_days: 3, owner_id: null };
  const saved = {
    user_id: 'a',
    id: 'canonical',
    plan_id: 'p',
    status: 'active',
    updated_at: note.updatedAt,
    started_at: note.createdAt,
    created_at: note.createdAt,
  };
  const send = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json([plan]))
    .mockResolvedValueOnce(Response.json({ ...plan, days: [{ plan_id: 'p', day: 1 }] }))
    .mockResolvedValueOnce(Response.json({ rows: [saved], saved: [saved], cursor: null, hasMore: false }))
    .mockResolvedValueOnce(Response.json({ rows: [] }));
  await syncPlanCatalog('a');
  expect(usePlanCatalogStore.getState().plans.p).toMatchObject(plan);
  usePlanEnrollmentsStore.getState().start('a', 'p');
  usePlanCompletionsStore.setState({
    byKey: { 'a:local:1': { userId: 'a', userPlanId: 'local', day: 1, completedAt: note.createdAt } },
  });
  await syncEnrollments('a');
  await syncPlanCompletions('a');
  expect(JSON.parse(String(send.mock.calls[3][1]?.body))).toEqual({ changes: [{ user_plan_id: 'canonical', day: 1 }] });
});
it('separates reading history when accounts change on one device', async () => {
  const progress = useReadingProgressStore.getState();
  progress.switchOwner('a');
  progress.markChapterRead(42, 1);
  progress.switchOwner(null);
  progress.switchOwner('b');
  bindSession({ id: 'b', cookie: 'session=b' });
  const send = jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ rows: [] }));
  await syncReadingProgress('b');
  expect(JSON.parse(String(send.mock.calls[0][1]?.body)).changes).toEqual([]);
  progress.switchOwner('a');
  expect(useReadingProgressStore.getState().readChapters['42:1']).toBe(true);
});
it('applies a later server tombstone within the same millisecond', async () => {
  const updated_at = '2026-03-01T00:00:00.123Z';
  useNotesStore.setState({ byKey: { [key]: { ...note, dirty: false, updatedAt: updated_at } } });
  const row = {
    ...notesSync.toRemote(note),
    updated_at,
    sync_time: '2026-03-01T00:00:00.123987Z',
    deleted_at: updated_at,
  };
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ rows: [row], saved: [], cursor: null, hasMore: false }));
  await syncCollection(notesSync, 'a');
  expect(useNotesStore.getState().byKey[key].deletedAt).toBe(updated_at);
});
it('keeps an oversized note pending while saving valid notes in bounded requests', async () => {
  const notes = Array.from({ length: 90 }, (_, i) => ({
    ...note,
    verse: i + 1,
    body: 'a'.repeat(i === 0 ? 50001 : 50000),
  }));
  useNotesStore.setState({ byKey: Object.fromEntries(notes.map((n) => [notesSync.keyOf('a', 43, 3, n.verse), n])) });
  const send = jest.spyOn(globalThis, 'fetch').mockImplementation(async (_, init) => {
    const body = String(init?.body);
    const changes = JSON.parse(body).changes as { body: string }[];
    if (body.length > 4194304 || changes.some((c) => c.body.length > 50000)) return Response.json({}, { status: 400 });
    return Response.json({
      saved: changes.map((c) => ({ ...c, user_id: 'a', updated_at: note.updatedAt })),
      rows: [],
      cursor: null,
      hasMore: false,
    });
  });
  expect(await syncCollection(notesSync, 'a')).toMatchObject({ pushed: 89, errored: true });
  expect(send.mock.calls.length).toBeGreaterThan(1);
  expect(useNotesStore.getState().byKey[notesSync.keyOf('a', 43, 3, 1)].dirty).toBe(true);
});

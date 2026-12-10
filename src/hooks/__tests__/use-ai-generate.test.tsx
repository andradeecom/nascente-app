import { renderHook, waitFor } from '@testing-library/react-native';
import { createQueryWrapper } from '@/test-utils/query-wrapper';
import { useAiGenerate } from '../use-ai-generate';
import { callAiGenerate } from '@/services/ai';
import { useAiCacheStore } from '@/stores/ai-cache';
import { AiGenerateError, aiCacheKey, type AiGenerateRequest } from '@/types/ai';
import { capture } from '@/lib/posthog';

jest.mock('@/services/ai', () => ({ callAiGenerate: jest.fn() }));

const mockedCall = callAiGenerate as jest.MockedFunction<typeof callAiGenerate>;
const mockedCapture = capture as jest.MockedFunction<typeof capture>;

const params: AiGenerateRequest & { enabled: boolean } = {
  translationId: 'bibliaLivre',
  bookId: 43,
  chapter: 3,
  verseStart: 16,
  verseEnd: 16,
  promptType: 'explain',
  passageText: 'Porque Deus amou o mundo…',
  locale: 'pt',
  reference: 'João 3:16',
  enabled: true,
};

const KEY = aiCacheKey('bibliaLivre', 43, 3, 16, 16, 'explain', 'pt');

function capturedEvents(name: string) {
  return mockedCapture.mock.calls.filter(([event]) => event === name).map(([, props]) => props);
}

beforeEach(() => {
  useAiCacheStore.setState({ byKey: {} });
  mockedCapture.mockClear();
  mockedCall.mockReset();
});

describe('useAiGenerate — cache behaviour', () => {
  it('calls the Edge Function on a cache miss and stores the result', async () => {
    mockedCall.mockResolvedValue({ content: 'an explanation', fromCache: false });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedCall).toHaveBeenCalledTimes(1);
    expect(useAiCacheStore.getState().byKey[KEY]).toMatchObject({ content: 'an explanation' });
  });

  it('serves a local cache hit WITHOUT calling the Edge Function', async () => {
    useAiCacheStore.setState({
      byKey: { [KEY]: { content: 'cached explanation', fetchedAt: '2026-01-01T00:00:00.000Z' } },
    });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());

    await waitFor(() => expect(result.current.data?.content).toBe('cached explanation'));
    expect(mockedCall).not.toHaveBeenCalled();
  });

  it('marks a locally-cached result as fromCache', async () => {
    useAiCacheStore.setState({
      byKey: { [KEY]: { content: 'cached', fetchedAt: '2026-01-01T00:00:00.000Z' } },
    });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());

    await waitFor(() => expect(result.current.data?.fromCache).toBe(true));
  });

  it('does not fetch at all while disabled (sheets mount closed)', async () => {
    mockedCall.mockResolvedValue({ content: 'x', fromCache: false });

    await renderHook(() => useAiGenerate({ ...params, enabled: false }), createQueryWrapper());

    expect(mockedCall).not.toHaveBeenCalled();
    expect(capturedEvents('ai_generate_requested')).toHaveLength(0);
  });

  it('keys the cache by prompt type, so two tools on one passage do not collide', async () => {
    useAiCacheStore.setState({
      byKey: { [KEY]: { content: 'the explanation', fetchedAt: '2026-01-01T00:00:00.000Z' } },
    });
    mockedCall.mockResolvedValue({ content: 'the devotional', fromCache: false });

    const { result } = await renderHook(
      () => useAiGenerate({ ...params, promptType: 'devotional' }),
      createQueryWrapper()
    );

    await waitFor(() => expect(result.current.data?.content).toBe('the devotional'));
    expect(mockedCall).toHaveBeenCalledTimes(1);
  });
});

describe('useAiGenerate — analytics contract', () => {
  it('captures exactly one requested event per open, on a miss', async () => {
    mockedCall.mockResolvedValue({ content: 'x', fromCache: false });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(capturedEvents('ai_generate_requested')).toEqual([{ prompt_type: 'explain' }]);
  });

  it('fires no ai_generate_* event on a warm local cache — those count misses, not opens', async () => {
    useAiCacheStore.setState({
      byKey: { [KEY]: { content: 'cached', fetchedAt: '2026-01-01T00:00:00.000Z' } },
    });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.data?.content).toBe('cached'));

    expect(capturedEvents('ai_generate_requested')).toHaveLength(0);
    expect(capturedEvents('ai_generate_succeeded')).toHaveLength(0);
  });

  it('fires no event on a warm reopen either, even as a brand-new query client', async () => {
    mockedCall.mockResolvedValue({ content: 'fresh', fromCache: false });

    const first = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    expect(capturedEvents('ai_generate_requested')).toHaveLength(1);

    mockedCapture.mockClear();

    const second = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(second.result.current.data?.content).toBe('fresh'));

    expect(capturedEvents('ai_generate_requested')).toHaveLength(0);
    expect(mockedCall).toHaveBeenCalledTimes(1);
  });

  it('fires ai_tool_opened on a warm local cache — the engagement metric', async () => {
    useAiCacheStore.setState({
      byKey: { [KEY]: { content: 'cached', fetchedAt: '2026-01-01T00:00:00.000Z' } },
    });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.data?.content).toBe('cached'));

    expect(capturedEvents('ai_tool_opened')).toEqual([{ prompt_type: 'explain', from_cache: true }]);
  });

  it('fires ai_tool_opened EXACTLY once on a miss — the cache write must not double-count', async () => {
    mockedCall.mockResolvedValue({ content: 'fresh', fromCache: false });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(capturedEvents('ai_tool_opened')).toEqual([{ prompt_type: 'explain', from_cache: false }]);
  });

  it('does not fire ai_tool_opened while the sheet is closed', async () => {
    useAiCacheStore.setState({
      byKey: { [KEY]: { content: 'cached', fetchedAt: '2026-01-01T00:00:00.000Z' } },
    });

    await renderHook(() => useAiGenerate({ ...params, enabled: false }), createQueryWrapper());

    expect(capturedEvents('ai_tool_opened')).toHaveLength(0);
  });

  it('counts a reopen as a second ai_tool_opened, unlike ai_generate_*', async () => {
    mockedCall.mockResolvedValue({ content: 'fresh', fromCache: false });

    const first = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));

    const second = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(second.result.current.data?.content).toBe('fresh'));

    expect(capturedEvents('ai_tool_opened')).toHaveLength(2);
    expect(capturedEvents('ai_generate_requested')).toHaveLength(1);
  });

  it('flags a real generation as NOT from_cache — this is the billed path', async () => {
    mockedCall.mockResolvedValue({ content: 'fresh', fromCache: false });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(capturedEvents('ai_generate_succeeded')).toEqual([{ prompt_type: 'explain', from_cache: false }]);
  });

  it('propagates the SERVER cache flag, distinguishing a shared hit from a generation', async () => {
    mockedCall.mockResolvedValue({ content: 'shared', fromCache: true });

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(capturedEvents('ai_generate_succeeded')).toEqual([{ prompt_type: 'explain', from_cache: true }]);
  });

  it('captures the typed error code on failure', async () => {
    mockedCall.mockRejectedValue(new AiGenerateError('COST_CEILING_REACHED', 'out of credits'));

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(capturedEvents('ai_generate_failed')).toEqual([{ prompt_type: 'explain', code: 'COST_CEILING_REACHED' }]);
  });

  it('reports UNKNOWN for a non-typed error', async () => {
    mockedCall.mockRejectedValue(new Error('socket hang up'));

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(capturedEvents('ai_generate_failed')).toEqual([{ prompt_type: 'explain', code: 'UNKNOWN' }]);
  });

  it('does not cache a failed generation', async () => {
    mockedCall.mockRejectedValue(new AiGenerateError('GEMINI_ERROR'));

    const { result } = await renderHook(() => useAiGenerate(params), createQueryWrapper());
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(useAiCacheStore.getState().byKey[KEY]).toBeUndefined();
  });

  it('tags every event with the prompt type that distinguishes the five AI tools', async () => {
    mockedCall.mockResolvedValue({ content: 'x', fromCache: false });

    const { result } = await renderHook(
      () => useAiGenerate({ ...params, promptType: 'prayer_prompt' }),
      createQueryWrapper()
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(capturedEvents('ai_generate_requested')).toEqual([{ prompt_type: 'prayer_prompt' }]);
    expect(capturedEvents('ai_generate_succeeded')).toEqual([{ prompt_type: 'prayer_prompt', from_cache: false }]);
  });
});

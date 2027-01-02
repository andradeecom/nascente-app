import { savePlan } from '../api-plans';
import { bindSession } from '@/lib/api';
import { callAiPlanGenerate } from '../ai-plan';
import { callAiGenerate } from '../ai';
beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  bindSession({ id: 'a', cookie: 'session=a' });
});
afterEach(() => {
  bindSession(null);
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});
it('keeps the plan quota reset date available to the paywall', async () => {
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ error: 'AI_PLAN_LIMIT_REACHED', resetAt: '2027-01-01' }, { status: 429 }));
  await expect(callAiPlanGenerate({ topic: 'hope', days: 4, locale: 'en' })).rejects.toMatchObject({
    code: 'AI_PLAN_LIMIT_REACHED',
    resetAt: '2027-01-01',
  });
});
it('uses the study endpoint for a passage', async () => {
  const send = jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ content: 'text', fromCache: true }));
  const body = {
    translationId: 'KJV',
    bookId: 1,
    chapter: 1,
    verseStart: 1,
    verseEnd: 1,
    promptType: 'explain' as const,
    passageText: 'beginning',
    locale: 'en' as const,
  };
  await expect(callAiGenerate(body)).resolves.toMatchObject({ content: 'text' });
  expect(send).toHaveBeenCalledWith(
    'https://api.example.test/v1/ai/generate',
    expect.objectContaining({ body: JSON.stringify(body) })
  );
});
it('keeps the study usage-limit reset date available to the reader', async () => {
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ error: 'COST_CEILING_REACHED', resetAt: '2027-02-01' }, { status: 429 }));
  await expect(
    callAiGenerate({
      translationId: 'KJV',
      bookId: 1,
      chapter: 1,
      verseStart: 1,
      verseEnd: 1,
      promptType: 'explain',
      passageText: 'beginning',
      locale: 'en',
    })
  ).rejects.toMatchObject({ code: 'COST_CEILING_REACHED', resetAt: '2027-02-01' });
});
it('creates a personal plan and its readings together', async () => {
  const body = {
    title: 'Hope',
    description: '',
    locale: 'en',
    days: [{ day: 1, book_id: 1, chapter_start: 1, chapter_end: 1, ref_label: 'Genesis 1' }],
  };
  const send = jest.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: 'p', days: body.days }));
  await expect(savePlan('a', body)).resolves.toEqual({ plan: { id: 'p' }, days: body.days });
  expect(send).toHaveBeenCalledWith(
    'https://api.example.test/v1/plans',
    expect.objectContaining({ body: JSON.stringify(body) })
  );
});

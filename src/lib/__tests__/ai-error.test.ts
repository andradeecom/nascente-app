import { AiGenerateError } from '@/types/ai';
import { aiErrorPresentation } from '../ai-error';

describe('aiErrorPresentation', () => {
  it('uses the offline warning and keeps retry available for offline failures', () => {
    expect(aiErrorPresentation(new AiGenerateError('OFFLINE'), 'ai.explain.error', 'en')).toEqual({
      key: 'ai.errors.offline',
      options: undefined,
      canRetry: true,
    });
  });

  it('keeps the tool-specific message and retry for other failures', () => {
    expect(aiErrorPresentation(new AiGenerateError('GEMINI_ERROR'), 'ai.prayer.error', 'pt')).toEqual({
      key: 'ai.prayer.error',
      options: undefined,
      canRetry: true,
    });
  });

  it.each([
    ['en', 'February 1, 2027'],
    ['pt', '1 de fevereiro de 2027'],
    ['es', '1 de febrero de 2027'],
  ] as const)('shows the localized usage-limit reset date in %s and hides retry', (locale, date) => {
    const error = new AiGenerateError('COST_CEILING_REACHED', undefined, '2027-02-01T12:00:00.000Z');

    expect(aiErrorPresentation(error, 'ai.devotional.error', locale)).toEqual({
      key: 'ai.errors.usageLimit',
      options: { date },
      canRetry: false,
    });
  });

  it('hides retry for the usage limit even when the reset date is missing', () => {
    expect(aiErrorPresentation(new AiGenerateError('COST_CEILING_REACHED'), 'ai.explain.error', 'en')).toEqual({
      key: 'ai.errors.usageLimitWithoutDate',
      options: undefined,
      canRetry: false,
    });
  });
});

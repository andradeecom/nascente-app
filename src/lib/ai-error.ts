import type { TranslateOptions } from 'i18n-js';
import type { TxKeyPath } from '@/i18n';
import type { AiGenerateError } from '@/types/ai';
import type { Locales } from '@/types/locales';

export type AiErrorPresentation = {
  key: TxKeyPath;
  options?: TranslateOptions;
  canRetry: boolean;
};

function resetDate(resetAt: string): Date | null {
  const source = /^\d{4}-\d{2}-\d{2}$/.test(resetAt) ? `${resetAt}T12:00:00Z` : resetAt;
  const date = new Date(source);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function aiErrorPresentation(
  error: AiGenerateError,
  fallbackKey: TxKeyPath,
  locale: Locales
): AiErrorPresentation {
  if (error.code === 'OFFLINE') return { key: 'ai.errors.offline', options: undefined, canRetry: true };
  if (error.code === 'COST_CEILING_REACHED') {
    const reset = error.resetAt ? resetDate(error.resetAt) : null;
    if (!reset) return { key: 'ai.errors.usageLimitWithoutDate', options: undefined, canRetry: false };
    return {
      key: 'ai.errors.usageLimit',
      options: { date: reset.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) },
      canRetry: false,
    };
  }
  return { key: fallbackKey, options: undefined, canRetry: true };
}

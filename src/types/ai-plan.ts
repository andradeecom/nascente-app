export const AI_PLAN_MIN_DAYS = 3;
export const AI_PLAN_MAX_DAYS = 40;

export type AiPlanGenerateRequest = {
  topic: string;
  days: number;
  locale: 'en' | 'es' | 'pt';
};

export type AiPlanDay = {
  day: number;
  book_id: number;
  chapter_start: number;
  chapter_end: number;
};

export type AiPlanPreview = {
  title: string;
  description: string;
  days: AiPlanDay[];
  totalDays: number;
};

export type AiPlanGenerateErrorCode =
  | 'NOT_AUTHENTICATED'
  | 'NOT_PRO'
  | 'BAD_REQUEST'
  | 'GEMINI_ERROR'
  | 'AI_PLAN_LIMIT_REACHED'
  | 'COST_CEILING_REACHED'
  | 'INTERNAL_ERROR';

export class AiPlanGenerateError extends Error {
  readonly code: AiPlanGenerateErrorCode;
  readonly resetAt?: string;
  constructor(code: AiPlanGenerateErrorCode, message?: string, resetAt?: string) {
    super(message ?? code);
    this.name = 'AiPlanGenerateError';
    this.code = code;
    this.resetAt = resetAt;
  }
}

export function isAiPlanQuotaError(error: unknown): error is AiPlanGenerateError {
  return (
    error instanceof AiPlanGenerateError &&
    (error.code === 'AI_PLAN_LIMIT_REACHED' || error.code === 'COST_CEILING_REACHED')
  );
}

export function daysUntilReset(resetAt: string | undefined): number {
  if (!resetAt) return 0;
  const ms = new Date(`${resetAt}T00:00:00Z`).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)));
}

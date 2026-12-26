import { ApiError } from '@/lib/api';
import type { AiGenerateErrorCode } from '@/types/ai';

export function studyError(error: unknown): AiGenerateErrorCode {
  if (error instanceof ApiError) {
    if (error.code === 'COST_CEILING_REACHED') return error.code;
    if (error.status === 401) return 'NOT_AUTHENTICATED';
    if (error.status === 403) return 'NOT_PRO';
    if (error.status === 400) return 'BAD_REQUEST';
    if (error.status === 503) return 'GEMINI_ERROR';
  }
  return 'INTERNAL_ERROR';
}

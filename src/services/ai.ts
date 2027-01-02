import { apiRequest, ApiError } from '@/lib/api';
import { studyError } from './api-ai';
import { AiGenerateError, type AiGenerateRequest, type AiGenerateResponse } from '@/types/ai';

export async function callAiGenerate(request: AiGenerateRequest): Promise<AiGenerateResponse> {
  try {
    return await apiRequest('/ai/generate', { body: request });
  } catch (error) {
    throw new AiGenerateError(studyError(error), undefined, error instanceof ApiError ? error.resetAt : undefined);
  }
}

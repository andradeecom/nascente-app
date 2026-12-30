import { apiRequest, ApiError } from '@/lib/api';
import { studyError } from './api-ai';
import { AiPlanGenerateError, type AiPlanGenerateRequest, type AiPlanPreview } from '@/types/ai-plan';

export async function callAiPlanGenerate(request: AiPlanGenerateRequest): Promise<AiPlanPreview> {
  try {
    return await apiRequest('/ai/plans', { body: request });
  } catch (error) {
    const api = error instanceof ApiError ? error : null;
    throw new AiPlanGenerateError(
      api?.code === 'AI_PLAN_LIMIT_REACHED' ? api.code : studyError(error),
      undefined,
      api?.resetAt
    );
  }
}

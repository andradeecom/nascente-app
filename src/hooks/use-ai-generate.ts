import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { useAiCacheStore } from '@/stores/ai-cache';
import { callAiGenerate } from '@/services/ai';
import { aiCacheKey, AiGenerateError, type AiGenerateRequest } from '@/types/ai';
import { capture } from '@/lib/posthog';

export const aiKeys = {
  generate: (
    translationId: string,
    bookId: number,
    chapter: number,
    verseStart: number,
    verseEnd: number,
    promptType: AiGenerateRequest['promptType'],
    locale: AiGenerateRequest['locale']
  ) => ['ai', 'generate', translationId, bookId, chapter, verseStart, verseEnd, promptType, locale] as const,
};

type UseAiGenerateParams = AiGenerateRequest & {
  enabled: boolean;
};

export function useAiGenerate({
  translationId,
  bookId,
  chapter,
  verseStart,
  verseEnd,
  promptType,
  passageText,
  locale,
  reference,
  enabled,
}: UseAiGenerateParams) {
  const cacheKey = aiCacheKey(translationId, bookId, chapter, verseStart, verseEnd, promptType, locale);
  const localCacheGet = useAiCacheStore((s) => s.get);
  const localCacheSet = useAiCacheStore((s) => s.set);

  const localEntry = localCacheGet(cacheKey);
  const activeQueryKey = aiKeys.generate(translationId, bookId, chapter, verseStart, verseEnd, promptType, locale);
  const queryKey = enabled ? activeQueryKey : (['ai', 'generate', 'disabled', promptType] as const);

  useEffect(() => {
    if (!enabled) return;
    const fromCache = useAiCacheStore.getState().get(cacheKey) != null;
    capture('ai_tool_opened', { prompt_type: promptType, from_cache: fromCache });
  }, [enabled, cacheKey, promptType]);

  return useQuery({
    queryKey,
    enabled,
    retry: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
    gcTime: Infinity,
    initialData: enabled && localEntry ? { content: localEntry.content, fromCache: true } : undefined,
    queryFn: async () => {
      const cached = localCacheGet(cacheKey);
      if (cached) {
        capture('ai_generate_succeeded', { prompt_type: promptType, from_cache: true });
        return { content: cached.content, fromCache: true };
      }

      try {
        const network = await NetInfo.fetch().catch(() => null);
        if (network?.isConnected === false || network?.isInternetReachable === false) {
          throw new AiGenerateError('OFFLINE');
        }

        capture('ai_generate_requested', { prompt_type: promptType });
        const result = await callAiGenerate({
          translationId,
          bookId,
          chapter,
          verseStart,
          verseEnd,
          promptType,
          passageText,
          locale,
          reference,
        });

        localCacheSet(cacheKey, { content: result.content, fetchedAt: new Date().toISOString() });
        capture('ai_generate_succeeded', { prompt_type: promptType, from_cache: result.fromCache });
        return result;
      } catch (error) {
        capture('ai_generate_failed', {
          prompt_type: promptType,
          code: error instanceof AiGenerateError ? error.code : 'UNKNOWN',
        });
        throw error;
      }
    },
  });
}

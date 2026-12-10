// @ts-nocheck — Deno edge function; type-checked by Deno at deploy, not the app's tsserver.
import { PostHog } from 'npm:posthog-node@4';

const apiKey = Deno.env.get('POSTHOG_API_KEY');
const host = Deno.env.get('POSTHOG_HOST') ?? 'https://eu.i.posthog.com';

export function createPostHog() {
  if (!apiKey) return null;
  return new PostHog(apiKey, { host, flushAt: 1, flushInterval: 0 });
}

export function captureAiGeneration(
  posthog,
  {
    distinctId,
    model,
    inputTokens,
    outputTokens,
    latencySeconds,
    promptType,
    locale,
    isError = false,
    error,
    traceId,
  }
) {
  if (!posthog) return;

  posthog.capture({
    distinctId,
    event: '$ai_generation',
    properties: {
      $ai_trace_id: traceId ?? crypto.randomUUID(),
      $ai_model: model,
      $ai_provider: 'gemini',
      $ai_input_tokens: inputTokens ?? 0,
      $ai_output_tokens: outputTokens ?? 0,
      $ai_latency: latencySeconds,
      $ai_is_error: isError,
      ...(error ? { $ai_error: error } : {}),
      prompt_type: promptType,
      locale,
    },
  });
}

export async function flushPostHog(posthog) {
  if (!posthog) return;
  try {
    await posthog.shutdown();
  } catch {
  }
}

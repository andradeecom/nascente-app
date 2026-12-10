// @ts-nocheck — Deno edge function helper; type-checked by Deno at deploy, not the app's tsserver.

export const GEMINI_MODEL = 'gemini-3.8-flash';
export const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

export const GEMINI_INPUT_COST_PER_TOKEN = 0.75 / 1_000_000;
export const GEMINI_OUTPUT_COST_PER_TOKEN = 3.75 / 1_000_000;

export function buildInteractionsRequest({
  model = GEMINI_MODEL,
  systemInstruction,
  input,
  store = false,
  responseFormat = null,
  generationConfig,
}) {
  const body = {
    model,
    system_instruction: systemInstruction,
    input,
    store,
    generation_config: generationConfig,
  };

  if (responseFormat) {
    body.response_format = responseFormat;
  }

  return body;
}

export function extractTextFromInteraction(interactionJson) {
  const modelOutputStep = interactionJson?.steps?.findLast?.((step) => step.type === 'model_output');
  const textParts = modelOutputStep?.content?.filter?.((part) => part.type === 'text');
  return textParts?.length ? textParts.map((part) => part.text).join('') : null;
}

export function extractUsageFromInteraction(interactionJson) {
  return {
    inputTokens: interactionJson?.usage?.total_input_tokens ?? null,
    outputTokens: interactionJson?.usage?.total_output_tokens ?? null,
  };
}

export function calculateGeminiCost(inputTokens, outputTokens) {
  return (inputTokens ?? 0) * GEMINI_INPUT_COST_PER_TOKEN + (outputTokens ?? 0) * GEMINI_OUTPUT_COST_PER_TOKEN;
}

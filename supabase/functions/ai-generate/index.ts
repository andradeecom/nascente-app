// @ts-nocheck — Deno edge function; type-checked by Deno at deploy, not the app's tsserver.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { createPostHog, captureAiGeneration, flushPostHog } from '../_shared/posthog.ts';
import {
  GEMINI_ENDPOINT,
  buildInteractionsRequest,
  calculateGeminiCost,
  extractTextFromInteraction,
  extractUsageFromInteraction,
} from '../_shared/gemini-interactions.ts';

const GEMINI_MODEL = 'gemini-3.8-flash';

const PROMPT_TYPES = ['explain', 'explain_simple', 'chapter_summary', 'devotional', 'prayer_prompt'];
// Keep in sync with AI_PROMPT_VERSION in src/types/ai.ts.
const PROMPT_VERSION = 7;
const LOCALES = ['en', 'es', 'pt'];
const MAX_PASSAGE_TEXT_LENGTH = 20000;
const MAX_TRANSLATION_ID_LENGTH = 64;
const MAX_REFERENCE_LENGTH = 128;

const MONTHLY_COST_CEILING_USD = 1.5;

const LANGUAGE_NAMES = { pt: 'Português', es: 'Español', en: 'English' };

function systemPrompt(promptType, locale, reference) {
  const lang = LANGUAGE_NAMES[locale] ?? 'Português';
  const passageLine = reference ? ` The passage is ${reference}.` : '';
  const suffix =
    `Always write in ${lang}. Always complete your full response — never cut off mid-sentence or mid-paragraph.`;

  switch (promptType) {
    case 'explain':
      return `You are a knowledgeable biblical commentator.${passageLine} When given a Bible passage, write exactly 3 complete paragraphs: (1) historical and literary context, (2) meaning and theology of the passage, (3) its significance within the broader biblical narrative. Each paragraph should be 3–5 sentences. Be accurate, reverent, and substantive. ${suffix}`;

    case 'explain_simple':
      return `You are a patient and warm Bible teacher helping someone who has never read the Bible before.${passageLine} When given a passage, write exactly 3 complete paragraphs explaining what it means in simple, everyday language — no jargon, no assumed knowledge. Use a friendly, encouraging tone. Each paragraph should be 3–4 sentences. ${suffix}`;

    case 'chapter_summary':
      return `You are a Bible study guide author.${passageLine} When given the text of a Bible chapter, write exactly 3 complete paragraphs: (1) the main events or teachings, (2) the key theological themes, (3) why this chapter matters in its broader biblical context. Each paragraph should be 3–5 sentences. Be clear and substantive. ${suffix}`;

    case 'devotional':
      return `You are a devotional writer helping readers connect Scripture to daily life.${passageLine} When given a Bible verse, write a personal reflection of 4–5 sentences on its meaning and relevance today, followed by a single journaling question that invites honest self-reflection. Separate them with a line containing only "---". ${suffix}`;

    case 'prayer_prompt':
      return `You are a prayer guide helping readers turn a Bible passage into prayer.${passageLine} When given a passage, write a short, warm prayer prompt of 3–4 sentences in the second person ("you" addressing God or reflecting on the reader's own words), rooted in the specific themes of the passage — not generic. Do not include a title or introduction, just the prayer text itself. ${suffix}`;

    default:
      return `You are a helpful Bible study assistant.${passageLine} ${suffix}`;
  }
}

function maxOutputTokens(promptType) {
  if (promptType === 'prayer_prompt') return 350;
  if (promptType === 'devotional') return 700;
  if (promptType === 'chapter_summary') return 1600;
  return 1300;
}

const CYCLE_LENGTH_MS = 30 * 24 * 60 * 60 * 1000;

function currentCycleStart(proSince) {
  if (!proSince) {
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);
    return monthStart.toISOString().slice(0, 10);
  }

  const anchor = new Date(proSince).getTime();
  const now = Date.now();
  const cyclesElapsed = Math.floor((now - anchor) / CYCLE_LENGTH_MS);
  const cycleStart = new Date(anchor + cyclesElapsed * CYCLE_LENGTH_MS);
  return cycleStart.toISOString().slice(0, 10);
}

Deno.serve(async (req) => {
  try {
    return await handleRequest(req);
  } catch (err) {
    console.error('Unhandled error in ai-generate', err);
    return json({ error: 'INTERNAL_ERROR', message: 'Something went wrong' }, 500);
  }
});

async function handleRequest(req) {
  if (req.method !== 'POST') {
    return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'BAD_REQUEST', message: 'Invalid JSON' }, 400);
  }

  const { translationId, bookId, chapter, verseStart, verseEnd, promptType, passageText, locale, reference } =
    body ?? {};

  const isValidInt = (n) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 200000;

  if (
    typeof translationId !== 'string' ||
    !translationId.trim() ||
    translationId.length > MAX_TRANSLATION_ID_LENGTH ||
    !isValidInt(bookId) ||
    !isValidInt(chapter) ||
    !isValidInt(verseStart) ||
    !isValidInt(verseEnd) ||
    !PROMPT_TYPES.includes(promptType) ||
    typeof passageText !== 'string' ||
    !passageText.trim() ||
    passageText.length > MAX_PASSAGE_TEXT_LENGTH ||
    !LOCALES.includes(locale)
  ) {
    return json({ error: 'BAD_REQUEST', message: 'Missing or invalid fields' }, 400);
  }

  const referenceLabel =
    typeof reference === 'string' && reference.trim() && reference.length <= MAX_REFERENCE_LENGTH
      ? reference.trim()
      : null;

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'NOT_AUTHENTICATED' }, 401);

  const userClient = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error: authError } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: 'NOT_AUTHENTICATED' }, 401);

  const { data: profile } = await userClient.from('profiles').select('tier, pro_since').eq('id', user.id).maybeSingle();
  if (profile?.tier !== 'pro') return json({ error: 'NOT_PRO', message: 'This feature requires a Pro subscription' }, 403);

  const adminClient = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));

  const cycleKey = currentCycleStart(profile.pro_since);

  const { data: usage } = await adminClient
    .from('ai_usage')
    .select('cost_usd')
    .eq('user_id', user.id)
    .eq('month', cycleKey)
    .maybeSingle();

  if ((usage?.cost_usd ?? 0) >= MONTHLY_COST_CEILING_USD) {
    return json({ error: 'COST_CEILING_REACHED', message: 'Monthly AI usage limit reached' }, 429);
  }

  const { data: cached } = await adminClient
    .from('ai_cache')
    .select('content')
    .eq('translation_id', translationId)
    .eq('book_id', bookId)
    .eq('chapter', chapter)
    .eq('verse_start', verseStart)
    .eq('verse_end', verseEnd)
    .eq('prompt_type', promptType)
    .eq('prompt_version', PROMPT_VERSION)
    .eq('locale', locale)
    .maybeSingle();

  if (cached?.content) {
    return json({ content: cached.content, fromCache: true });
  }

  const geminiKey = Deno.env.get('GOOGLE_GEMINI_API_KEY');
  if (!geminiKey) {
    console.error('GOOGLE_GEMINI_API_KEY not set');
    return json({ error: 'INTERNAL_ERROR', message: 'AI provider not configured' }, 500);
  }

  let geminiContent;
  let inputTokens = null;
  let outputTokens = null;

  const posthog = createPostHog();
  const startedAt = Date.now();
  const elapsedSeconds = () => (Date.now() - startedAt) / 1000;
  const aiContext = { distinctId: user.id, model: GEMINI_MODEL, promptType, locale };

  try {
    const geminiRes = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiKey,
      },
      body: JSON.stringify(
        buildInteractionsRequest({
          model: GEMINI_MODEL,
          systemInstruction: systemPrompt(promptType, locale, referenceLabel),
          input: passageText,
          generationConfig: {
            max_output_tokens: maxOutputTokens(promptType),
            temperature: 0.7,
            thinking_level: 'low',
          },
        })
      ),
    });

    if (!geminiRes.ok) {
      const errBody = await geminiRes.text();
      console.error('Gemini error', geminiRes.status, errBody);
      captureAiGeneration(posthog, {
        ...aiContext,
        latencySeconds: elapsedSeconds(),
        isError: true,
        error: `HTTP ${geminiRes.status}`,
      });
      await flushPostHog(posthog);
      return json({ error: 'GEMINI_ERROR', message: 'AI generation failed' }, 503);
    }

    const geminiJson = await geminiRes.json();
    geminiContent = extractTextFromInteraction(geminiJson);
    const usage = extractUsageFromInteraction(geminiJson);
    inputTokens = usage.inputTokens;
    outputTokens = usage.outputTokens;

    const stepStatus = geminiJson?.steps?.findLast?.((step) => step.type === 'model_output')?.status;
    if (stepStatus && stepStatus !== 'done') {
      console.warn(`Gemini model_output status=${stepStatus} outputTokens=${outputTokens} promptType=${promptType}`);
    }

    if (!geminiContent) {
      console.error('Unexpected Gemini response shape', JSON.stringify(geminiJson));
      captureAiGeneration(posthog, {
        ...aiContext,
        inputTokens,
        outputTokens,
        latencySeconds: elapsedSeconds(),
        isError: true,
        error: `Empty response (model_output status=${stepStatus ?? 'unknown'})`,
      });
      await flushPostHog(posthog);
      return json({ error: 'GEMINI_ERROR', message: 'Empty AI response' }, 503);
    }
  } catch (err) {
    console.error('Gemini fetch failed', err);
    captureAiGeneration(posthog, {
      ...aiContext,
      latencySeconds: elapsedSeconds(),
      isError: true,
      error: err instanceof Error ? err.message : 'fetch failed',
    });
    await flushPostHog(posthog);
    return json({ error: 'GEMINI_ERROR', message: 'AI generation failed' }, 503);
  }

  captureAiGeneration(posthog, {
    ...aiContext,
    inputTokens,
    outputTokens,
    latencySeconds: elapsedSeconds(),
  });

  const { error: upsertError } = await adminClient.from('ai_cache').upsert(
    {
      translation_id: translationId,
      book_id: bookId,
      chapter,
      verse_start: verseStart,
      verse_end: verseEnd,
      prompt_type: promptType,
      prompt_version: PROMPT_VERSION,
      locale,
      content: geminiContent,
      model: GEMINI_MODEL,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
    },
    { onConflict: 'translation_id,book_id,chapter,verse_start,verse_end,prompt_type,prompt_version,locale' }
  );

  if (upsertError) {
    console.error('ai_cache upsert failed', upsertError);
  }

  const callCost = calculateGeminiCost(inputTokens, outputTokens);

  const { error: usageError } = await adminClient.rpc('increment_ai_usage', {
    p_user_id: user.id,
    p_month: cycleKey,
    p_cost_usd: callCost,
  });

  if (usageError) {
    console.error('ai_usage increment failed', usageError);
  }

  await flushPostHog(posthog);
  return json({ content: geminiContent, fromCache: false });
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

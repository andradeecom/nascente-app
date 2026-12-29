import { formatRangeReference, normalizeRange } from '@/lib/verse-range';
import { TRANSLATIONS, TRANSLATION_CREDITS, type TranslationId, type Verse } from '@/types/bible';

export const SHARE_PRESETS = {
  forest: { background: ['#2E4432', '#1B291E'], text: '#F4F4F0' },
  sage: { background: ['#7D9B80', '#EDF1ED'], text: '#121210' },
  mist: { background: ['#D2DCD3', '#F5F7F5'], text: '#121210' },
  paper: { background: ['#FFFFFF', '#FFFFFF'], text: '#121210' },
  parchment: { background: ['#EAE2D0', '#F7F4EC'], text: '#121210' },
  night: { background: ['#1C201D', '#2B312C'], text: '#F4F4F0' },
} as const;

export type ShareSource = 'reader' | 'verse_of_the_day';
export type ShareParams = {
  translationId: TranslationId;
  bookId: number;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  source: ShareSource;
};

export function normalizeShareSelection(a: number, b: number) {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || a < 1 || b < 1) return null;
  const range = normalizeRange(a, b);
  return range.end - range.start < 3 ? range : null;
}

function positiveInteger(value: unknown): number | null {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function parseShareParams(params: Record<string, unknown>): ShareParams | null {
  const { translationId, source } = params;
  const bookId = positiveInteger(params.bookId);
  const chapter = positiveInteger(params.chapter);
  const verseStart = positiveInteger(params.verseStart);
  const verseEnd = positiveInteger(params.verseEnd);
  if (
    typeof translationId !== 'string' ||
    !Object.prototype.hasOwnProperty.call(TRANSLATIONS, translationId) ||
    (source !== 'reader' && source !== 'verse_of_the_day') ||
    bookId === null ||
    chapter === null ||
    verseStart === null ||
    verseEnd === null ||
    verseStart > verseEnd ||
    verseEnd - verseStart >= 3
  )
    return null;
  return { translationId: translationId as TranslationId, source, bookId, chapter, verseStart, verseEnd };
}

export function buildShareCard(params: ShareParams, bookName: string, verses: Verse[]) {
  if (!bookName) return null;
  const selected: Verse[] = [];
  for (let number = params.verseStart; number <= params.verseEnd; number++) {
    const matches = verses.filter(
      (verse) => verse.bookId === params.bookId && verse.chapter === params.chapter && verse.verse === number
    );
    if (matches.length !== 1) return null;
    selected.push(matches[0]);
  }
  const credit = TRANSLATION_CREDITS.find((item) => item.id === params.translationId);
  if (!credit) return null;
  // NTBT §7 permits image quotes with text and reference; its one-time linked credit is in Settings.
  const credits =
    params.translationId === 'NTBT'
      ? [`${credit.title} (${credit.id})`]
      : credit.requiresAttribution
        ? [
            [credit.title, credit.copyright, credit.attribution, credit.license].filter(Boolean).join(' · '),
            ...[credit.attributionUrl, credit.licenseUrl, credit.sourceUrl].filter((url): url is string => !!url),
          ]
        : [credit.title];
  return {
    reference: formatRangeReference(bookName, params.chapter, { start: params.verseStart, end: params.verseEnd }),
    text: selected.map((verse) => verse.text).join('\n'),
    credits,
  };
}

export function shareFontSize(text: string): number {
  return Math.max(18, 38 - Math.floor(text.length / 100) * 2);
}

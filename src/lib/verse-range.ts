/**
 * Helpers for the Reader's multi-verse selection (long-press + drag).
 *
 * A selection is always a contiguous range of verse numbers within a single
 * chapter — `{ start, end }` with `start <= end`. A single-verse selection is
 * just `start === end`. Drag ordering doesn't matter: `normalizeRange` sorts
 * the anchor/focus endpoints so dragging upward produces the same range as
 * dragging downward.
 */
import type { Verse } from '@/types/bible';

export type VerseRange = { start: number; end: number };

/** Normalize any two endpoints (anchor + drag focus) into an ordered range. */
export function normalizeRange(a: number, b: number): VerseRange {
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

/** Every verse number in the range, ascending — for batch highlight/bookmark writes. */
export function rangeVerses(range: VerseRange): number[] {
  const verses: number[] = [];
  for (let v = range.start; v <= range.end; v += 1) verses.push(v);
  return verses;
}

/** Whether `verse` falls inside the range (inclusive). */
export function verseInRange(range: VerseRange | null, verse: number): boolean {
  return range != null && verse >= range.start && verse <= range.end;
}

/** "João 3:16" for a single verse, "João 3:16–18" for a range. */
export function formatRangeReference(bookName: string, chapter: number, range: VerseRange): string {
  const base = `${bookName} ${chapter}:${range.start}`;
  return range.end > range.start ? `${base}–${range.end}` : base;
}

/**
 * Build the AI `passageText` for a selection. A single verse passes its bare
 * text (identical to the old single-verse behavior, so its cache entries and
 * outputs are unchanged); a range joins verses with inline numbers, the same
 * shape `chapterPassageText` uses.
 */
export function buildPassageText(verses: Verse[] | undefined, range: VerseRange | null): string {
  if (range == null || !verses) return '';
  const inRange = verses.filter((v) => v.verse >= range.start && v.verse <= range.end);
  if (range.end === range.start) return inRange[0]?.text ?? '';
  return inRange.map((v) => `${v.verse}. ${v.text}`).join(' ');
}

/**
 * Map a content-space y coordinate (scroll offset + touch y inside the list)
 * to a verse index. `layouts` is index → row layout from `listRef.getLayout`;
 * unmeasured rows may be missing during fast auto-scroll, so this falls back
 * to the nearest measured row rather than returning null mid-drag.
 *
 * Returns null only when nothing has been measured at all.
 */
export function verseIndexAtOffset(
  layouts: { index: number; y: number; height: number }[],
  contentY: number
): number | null {
  if (layouts.length === 0) return null;

  // `layouts` may be sparse; sort by index for the binary search below.
  const sorted = [...layouts].sort((a, b) => a.index - b.index);

  let lo = 0;
  let hi = sorted.length - 1;
  let best = sorted[0];
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const row = sorted[mid];
    if (contentY < row.y) {
      hi = mid - 1;
    } else if (contentY >= row.y + row.height) {
      lo = mid + 1;
    } else {
      return row.index;
    }
    // Track the closest row so gaps (unmeasured neighbors) resolve sensibly.
    if (Math.abs(contentY - (row.y + row.height / 2)) < Math.abs(contentY - (best.y + best.height / 2))) {
      best = row;
    }
  }
  return best.index;
}

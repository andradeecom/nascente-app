import {
  normalizeRange,
  rangeVerses,
  verseInRange,
  formatRangeReference,
  buildPassageText,
  verseIndexAtOffset,
} from '../verse-range';
import type { Verse } from '@/types/bible';

const verse = (n: number): Verse => ({ id: n, bookId: 43, chapter: 3, verse: n, text: `text ${n}` });

describe('normalizeRange', () => {
  it('sorts endpoints regardless of drag direction', () => {
    expect(normalizeRange(5, 2)).toEqual({ start: 2, end: 5 });
    expect(normalizeRange(2, 5)).toEqual({ start: 2, end: 5 });
    expect(normalizeRange(3, 3)).toEqual({ start: 3, end: 3 });
  });
});

describe('rangeVerses', () => {
  it('expands the range inclusively', () => {
    expect(rangeVerses({ start: 16, end: 18 })).toEqual([16, 17, 18]);
    expect(rangeVerses({ start: 7, end: 7 })).toEqual([7]);
  });
});

describe('verseInRange', () => {
  const range = { start: 3, end: 6 };
  it('is inclusive of both ends', () => {
    expect(verseInRange(range, 3)).toBe(true);
    expect(verseInRange(range, 6)).toBe(true);
    expect(verseInRange(range, 4)).toBe(true);
  });
  it('is false outside the range or when null', () => {
    expect(verseInRange(range, 2)).toBe(false);
    expect(verseInRange(range, 7)).toBe(false);
    expect(verseInRange(null, 4)).toBe(false);
  });
});

describe('formatRangeReference', () => {
  it('formats single verses and ranges', () => {
    expect(formatRangeReference('João', 3, { start: 16, end: 16 })).toBe('João 3:16');
    expect(formatRangeReference('João', 3, { start: 16, end: 18 })).toBe('João 3:16–18');
  });
});

describe('buildPassageText', () => {
  const verses = [verse(1), verse(2), verse(3), verse(4)];

  it('returns bare text for a single verse (matches legacy behavior)', () => {
    expect(buildPassageText(verses, { start: 2, end: 2 })).toBe('text 2');
  });

  it('joins a range with inline verse numbers', () => {
    expect(buildPassageText(verses, { start: 2, end: 3 })).toBe('2. text 2 3. text 3');
  });

  it('returns empty for null range or missing verses', () => {
    expect(buildPassageText(verses, null)).toBe('');
    expect(buildPassageText(undefined, { start: 1, end: 2 })).toBe('');
    expect(buildPassageText(verses, { start: 9, end: 10 })).toBe('');
  });
});

describe('verseIndexAtOffset', () => {
  const layouts = [0, 1, 2, 3].map((i) => ({ index: i, y: i * 100, height: 100 }));

  it('finds the row containing the offset', () => {
    expect(verseIndexAtOffset(layouts, 0)).toBe(0);
    expect(verseIndexAtOffset(layouts, 250)).toBe(2);
    expect(verseIndexAtOffset(layouts, 399)).toBe(3);
  });

  it('clamps to the nearest row outside measured bounds', () => {
    expect(verseIndexAtOffset(layouts, -50)).toBe(0);
    expect(verseIndexAtOffset(layouts, 9999)).toBe(3);
  });

  it('falls back to the nearest measured row across gaps', () => {
    const sparse = [
      { index: 0, y: 0, height: 100 },
      { index: 4, y: 400, height: 100 },
    ];
    // y=250 is inside the unmeasured gap; nearest measured row wins.
    expect(verseIndexAtOffset(sparse, 250)).toBe(0);
    expect(verseIndexAtOffset(sparse, 350)).toBe(4);
  });

  it('returns null when nothing is measured', () => {
    expect(verseIndexAtOffset([], 100)).toBeNull();
  });
});

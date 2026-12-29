import {
  buildShareCard,
  normalizeShareSelection,
  parseShareParams,
  SHARE_PRESETS,
  shareFontSize,
} from '@/lib/verse-share';
import type { Verse } from '@/types/bible';
import { TRANSLATION_CREDITS } from '@/types/bible';

const params = {
  translationId: 'NTBT',
  bookId: '43',
  chapter: '3',
  verseStart: '16',
  verseEnd: '18',
  source: 'reader',
};

const verses: Verse[] = [16, 17, 18].map((verse) => ({
  id: verse,
  bookId: 43,
  chapter: 3,
  verse,
  text: verse === 16 ? '[marker] Exact text' : `Verse ${verse}`,
}));

describe('verse share data', () => {
  it('normalizes a reversed entry selection and accepts one or three verses', () => {
    expect(normalizeShareSelection(18, 16)).toEqual({ start: 16, end: 18 });
    expect(normalizeShareSelection(16, 16)).toEqual({ start: 16, end: 16 });
    expect(normalizeShareSelection(16, 19)).toBeNull();
    expect(parseShareParams(params)).not.toBeNull();
    expect(parseShareParams({ ...params, verseEnd: '16' })).not.toBeNull();
  });

  it('rejects invalid route parameters and reversed ranges', () => {
    for (const changes of [
      { verseStart: '18', verseEnd: '16' },
      { verseEnd: '19' },
      { chapter: ['3'] },
      { chapter: '1.5' },
      { chapter: '0' },
      { bookId: '-1' },
      { translationId: 'unknown' },
      { source: 'unknown' },
    ]) {
      expect(parseShareParams({ ...params, ...changes })).toBeNull();
    }
  });

  it('preserves exact text, uses the local book name and rejects missing verses', () => {
    const parsed = parseShareParams(params)!;
    expect(buildShareCard(parsed, 'Juan', verses)).toMatchObject({
      reference: 'Juan 3:16–18',
      text: '[marker] Exact text\nVerse 17\nVerse 18',
    });
    expect(buildShareCard(parsed, 'Juan', verses.slice(0, 2))).toBeNull();
  });

  it('uses a compact NTBT credit while preserving bracketed text and the exact reference', () => {
    const card = buildShareCard(parseShareParams(params)!, 'Juan', verses);
    expect(card).toMatchObject({
      reference: 'Juan 3:16–18',
      text: '[marker] Exact text\nVerse 17\nVerse 18',
      credits: ['Nueva Traducción BibliaTodo (NTBT)'],
    });
  });

  it('includes required translation credits without extra public-domain credits', () => {
    for (const [translationId, title, copyright, license, url] of [
      [
        'BibliaLivre',
        'Bíblia Livre',
        '© 2018 Diego Santos, Mario Sérgio, e Marco Teles',
        'CC BY 4.0',
        'https://creativecommons.org/licenses/by/4.0/',
      ],
      [
        'ONBV',
        'Open Nova Bíblia Viva (Biblica)',
        '© 2007, 2010 Biblica, Inc.',
        'CC BY-SA 4.0',
        'https://creativecommons.org/licenses/by-sa/4.0/',
      ],
      [
        'ONBVes',
        'Open Nueva Biblia Viva (Biblica)',
        '© 2008 Biblica, Inc.',
        'CC BY-SA 4.0',
        'https://creativecommons.org/licenses/by-sa/4.0/',
      ],
    ]) {
      const parsed = parseShareParams({ ...params, translationId })!;
      const footer = buildShareCard(parsed, 'Juan', verses)!.credits.join(' ');
      for (const expected of [title, copyright, license, url]) expect(footer).toContain(expected);
    }
    const parsed = parseShareParams({ ...params, translationId: 'WEB' })!;
    expect(buildShareCard(parsed, 'John', verses)?.credits.join(' ')).toBe('World English Bible');
  });

  it('includes applicable attribution metadata and license URLs without changing wording', () => {
    for (const id of ['BibliaLivre', 'ONBV', 'ONBVes']) {
      const credit = TRANSLATION_CREDITS.find((item) => item.id === id)!;
      const card = buildShareCard(parseShareParams({ ...params, translationId: id })!, 'Juan', verses)!;
      for (const value of [
        credit.copyright,
        credit.attribution,
        credit.attributionUrl,
        credit.license,
        credit.licenseUrl,
        credit.sourceUrl,
      ]) {
        if (value) expect(card.credits.join(' ')).toContain(value);
      }
    }
  });

  it('reduces font size for long text without going below the minimum', () => {
    expect(shareFontSize('x'.repeat(1000))).toBeLessThan(shareFontSize('short'));
    expect(shareFontSize('x'.repeat(10000))).toBeGreaterThanOrEqual(18);
  });

  it('uses AA contrast at every gradient stop', () => {
    const luminance = (hex: string) => {
      const channels = [1, 3, 5].map((offset) => {
        const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    };
    for (const preset of Object.values(SHARE_PRESETS)) {
      for (const background of preset.background) {
        const a = luminance(background);
        const b = luminance(preset.text);
        expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

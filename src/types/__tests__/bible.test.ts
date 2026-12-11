import { defaultTranslationForLocale, TRANSLATION_CREDITS, TRANSLATIONS } from '../bible';

describe('Bible translation registry', () => {
  it('has exactly one credit entry for every registered translation', () => {
    const translationIds = Object.keys(TRANSLATIONS).sort();
    const creditIds = TRANSLATION_CREDITS.map((credit) => credit.id).sort();

    expect(creditIds).toEqual(translationIds);
  });

  it('uses unique database files and table names', () => {
    const translations = Object.values(TRANSLATIONS);

    for (const key of ['dbFile', 'booksTable', 'versesTable'] as const) {
      expect(new Set(translations.map((translation) => translation[key])).size).toBe(translations.length);
    }
  });

  it('registers NTBT as a free offline Spanish translation', () => {
    expect(TRANSLATIONS.NTBT).toMatchObject({
      id: 'NTBT',
      label: 'Nueva Traducción BibliaTodo',
      lang: 'es',
      tier: 'free',
      dbFile: 'NTBT.db',
      booksTable: 'NTBT_books',
      versesTable: 'NTBT_verses',
    });
  });

  it('uses NTBT as the Spanish default', () => {
    expect(defaultTranslationForLocale('es')).toBe('NTBT');
  });

  it('defaults pt and en to BibliaLivre and WEB', () => {
    expect(defaultTranslationForLocale('pt-BR')).toBe('BibliaLivre');
    expect(defaultTranslationForLocale('en')).toBe('WEB');
  });

  it('currently offers every translation for free', () => {
    expect(Object.values(TRANSLATIONS).every((translation) => translation.tier === 'free')).toBe(true);
  });

  it('carries the required BibliaTodo attribution', () => {
    expect(TRANSLATION_CREDITS.find((credit) => credit.id === 'NTBT')).toMatchObject({
      requiresAttribution: true,
      copyright: 'Texto español NTBT © 2026 BibliaTodo LLC',
      attribution: 'BibliaTodo Bible Society',
      attributionUrl: 'https://www.bibliatodo.org/es/ntbt/',
      licenseUrl: 'https://accounts.bibliatodo.com/es/ntbt/licencia',
    });
  });
});

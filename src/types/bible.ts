export type TranslationId =
  'BibliaLivre' | 'RV1909' | 'NTBT' | 'WEB' | 'Almeida' | 'ONBV' | 'ONBVes' | 'KJV' | 'SSE' | 'ASV';

export const TOTAL_BIBLE_CHAPTERS = 1189;

export type TranslationTier = 'free' | 'pro';

export type TranslationMeta = {
  id: TranslationId;
  label: string;
  shortLabel: string;
  lang: 'pt' | 'es' | 'en';
  tier: TranslationTier;
  dbFile: string;
  booksTable: string;
  versesTable: string;
};

export type Book = {
  id: number;
  name: string;
};

export type Verse = {
  id: number;
  bookId: number;
  chapter: number;
  verse: number;
  text: string;
};

export type ChapterInfo = {
  chapter: number;
};

export type SearchResult = {
  bookId: number;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
};

export const TRANSLATIONS: Record<TranslationId, TranslationMeta> = {
  BibliaLivre: {
    id: 'BibliaLivre',
    label: 'Bíblia Livre',
    shortLabel: 'BL',
    lang: 'pt',
    tier: 'free',
    dbFile: 'BibliaLivre.db',
    booksTable: 'BibliaLivre_books',
    versesTable: 'BibliaLivre_verses',
  },
  RV1909: {
    id: 'RV1909',
    label: 'Reina-Valera 1909',
    shortLabel: 'RV1909',
    lang: 'es',
    tier: 'free',
    dbFile: 'RV1909.db',
    booksTable: 'RV1909_books',
    versesTable: 'RV1909_verses',
  },
  NTBT: {
    id: 'NTBT',
    label: 'Nueva Traducción BibliaTodo',
    shortLabel: 'NTBT',
    lang: 'es',
    tier: 'free',
    dbFile: 'NTBT.db',
    booksTable: 'NTBT_books',
    versesTable: 'NTBT_verses',
  },
  WEB: {
    id: 'WEB',
    label: 'World English Bible',
    shortLabel: 'WEB',
    lang: 'en',
    tier: 'free',
    dbFile: 'WEB.db',
    booksTable: 'WEB_books',
    versesTable: 'WEB_verses',
  },
  Almeida: {
    id: 'Almeida',
    label: 'Almeida 1911',
    shortLabel: 'Almeida',
    lang: 'pt',
    tier: 'free',
    dbFile: 'Almeida.db',
    booksTable: 'Almeida_books',
    versesTable: 'Almeida_verses',
  },
  ONBV: {
    id: 'ONBV',
    label: 'Open Nova Bíblia Viva (Biblica)',
    shortLabel: 'ONBV',
    lang: 'pt',
    tier: 'free',
    dbFile: 'ONBV.db',
    booksTable: 'ONBV_books',
    versesTable: 'ONBV_verses',
  },
  ONBVes: {
    id: 'ONBVes',
    label: 'Open Nueva Biblia Viva (Biblica)',
    shortLabel: 'ONBVes',
    lang: 'es',
    tier: 'free',
    dbFile: 'ONBVes.db',
    booksTable: 'ONBVes_books',
    versesTable: 'ONBVes_verses',
  },
  KJV: {
    id: 'KJV',
    label: 'King James Version',
    shortLabel: 'KJV',
    lang: 'en',
    tier: 'free',
    dbFile: 'KJV.db',
    booksTable: 'KJV_books',
    versesTable: 'KJV_verses',
  },
  SSE: {
    id: 'SSE',
    label: 'Sagradas Escrituras 1569',
    shortLabel: 'SSE',
    lang: 'es',
    tier: 'free',
    dbFile: 'SSE.db',
    booksTable: 'SSE_books',
    versesTable: 'SSE_verses',
  },
  ASV: {
    id: 'ASV',
    label: 'American Standard Version',
    shortLabel: 'ASV',
    lang: 'en',
    tier: 'free',
    dbFile: 'ASV.db',
    booksTable: 'ASV_books',
    versesTable: 'ASV_verses',
  },
};

export const FREE_TRANSLATIONS: TranslationMeta[] = Object.values(TRANSLATIONS).filter((t) => t.tier === 'free');

export const PRO_TRANSLATIONS: TranslationMeta[] = Object.values(TRANSLATIONS).filter((t) => t.tier === 'pro');

export type TranslationCredit = {
  id: TranslationId;
  title: string;
  license: string;
  requiresAttribution: boolean;
  copyright?: string;
  attribution?: string;
  attributionUrl?: string;
  licenseUrl?: string;
  sourceUrl: string;
};

export const TRANSLATION_CREDITS: TranslationCredit[] = [
  {
    id: 'BibliaLivre',
    title: 'Bíblia Livre',
    license: 'CC BY 4.0',
    requiresAttribution: true,
    copyright: '© 2018 Diego Santos, Mario Sérgio, e Marco Teles',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    sourceUrl: 'https://ebible.org/Scriptures/details.php?id=porbr2018',
  },
  {
    id: 'RV1909',
    title: 'Reina-Valera 1909',
    license: 'Public Domain',
    requiresAttribution: false,
    sourceUrl: 'https://ebible.org/Scriptures/details.php?id=spaRV1909',
  },
  {
    id: 'NTBT',
    title: 'Nueva Traducción BibliaTodo',
    license: 'BibliaTodo Free Use and Distribution Agreement 1.10',
    requiresAttribution: true,
    copyright: 'Texto español NTBT © 2026 BibliaTodo LLC',
    attribution: 'BibliaTodo Bible Society',
    attributionUrl: 'https://www.bibliatodo.org/es/ntbt/',
    licenseUrl: 'https://accounts.bibliatodo.com/es/ntbt/licencia',
    sourceUrl: 'https://www.bibliatodo.org/es/ntbt/',
  },
  {
    id: 'WEB',
    title: 'World English Bible',
    license: 'Public Domain',
    requiresAttribution: false,
    sourceUrl: 'https://api.getbible.net/v2/web',
  },
  {
    id: 'Almeida',
    title: 'Almeida Atualizada (1911)',
    license: 'GPL / Public Domain',
    requiresAttribution: false,
    sourceUrl: 'https://api.getbible.net/v2/almeida',
  },
  {
    id: 'ONBV',
    title: 'Open Nova Bíblia Viva (Biblica)',
    license: 'CC BY-SA 4.0',
    requiresAttribution: true,
    copyright: '© 2007, 2010 Biblica, Inc.',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: 'https://ebible.org/Scriptures/details.php?id=poronbv',
  },
  {
    id: 'ONBVes',
    title: 'Open Nueva Biblia Viva (Biblica)',
    license: 'CC BY-SA 4.0',
    requiresAttribution: true,
    copyright: '© 2008 Biblica, Inc.',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: 'https://ebible.org/Scriptures/details.php?id=spaonbv',
  },
  {
    id: 'KJV',
    title: 'King James Version',
    license: 'GPL / Public Domain',
    requiresAttribution: false,
    sourceUrl: 'https://api.getbible.net/v2/kjv',
  },
  {
    id: 'SSE',
    title: 'Sagradas Escrituras (1569)',
    license: 'Public Domain',
    requiresAttribution: false,
    sourceUrl: 'https://api.getbible.net/v2/sse',
  },
  {
    id: 'ASV',
    title: 'American Standard Version',
    license: 'Public Domain',
    requiresAttribution: false,
    sourceUrl: 'https://api.getbible.net/v2/asv',
  },
];

export function defaultTranslationForLocale(locale: string): TranslationId {
  if (locale.startsWith('pt')) return 'BibliaLivre';
  if (locale.startsWith('es')) return 'NTBT';
  return 'WEB';
}

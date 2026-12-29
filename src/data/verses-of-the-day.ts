export type VerseRef = {
  bookId: number;
  chapter: number;
  verse: number;
};

export const VERSES_OF_THE_DAY: VerseRef[] = [
  { bookId: 43, chapter: 3, verse: 16 },
  { bookId: 43, chapter: 1, verse: 1 },
  { bookId: 43, chapter: 14, verse: 6 },
  { bookId: 19, chapter: 23, verse: 1 },
  { bookId: 19, chapter: 46, verse: 1 },
  { bookId: 19, chapter: 27, verse: 1 },
  { bookId: 19, chapter: 37, verse: 4 },
  { bookId: 19, chapter: 118, verse: 24 },
  { bookId: 19, chapter: 119, verse: 105 },
  { bookId: 19, chapter: 121, verse: 1 },
  { bookId: 19, chapter: 91, verse: 1 },
  { bookId: 19, chapter: 34, verse: 8 },
  { bookId: 20, chapter: 3, verse: 5 },
  { bookId: 20, chapter: 3, verse: 6 },
  { bookId: 20, chapter: 16, verse: 3 },
  { bookId: 23, chapter: 40, verse: 31 },
  { bookId: 23, chapter: 41, verse: 10 },
  { bookId: 23, chapter: 26, verse: 3 },
  { bookId: 23, chapter: 43, verse: 2 },
  { bookId: 24, chapter: 29, verse: 11 },
  { bookId: 25, chapter: 3, verse: 22 },
  { bookId: 25, chapter: 3, verse: 23 },
  { bookId: 6, chapter: 1, verse: 9 },
  { bookId: 5, chapter: 31, verse: 6 },
  { bookId: 4, chapter: 6, verse: 24 },
  { bookId: 2, chapter: 14, verse: 14 },
  { bookId: 40, chapter: 6, verse: 33 },
  { bookId: 40, chapter: 11, verse: 28 },
  { bookId: 40, chapter: 28, verse: 19 },
  { bookId: 40, chapter: 5, verse: 16 },
  { bookId: 41, chapter: 10, verse: 27 },
  { bookId: 45, chapter: 8, verse: 28 },
  { bookId: 45, chapter: 8, verse: 38 },
  { bookId: 45, chapter: 12, verse: 2 },
  { bookId: 45, chapter: 15, verse: 13 },
  { bookId: 45, chapter: 5, verse: 8 },
  { bookId: 46, chapter: 13, verse: 4 },
  { bookId: 46, chapter: 10, verse: 13 },
  { bookId: 47, chapter: 5, verse: 17 },
  { bookId: 48, chapter: 5, verse: 22 },
  { bookId: 49, chapter: 2, verse: 8 },
  { bookId: 50, chapter: 4, verse: 13 },
  { bookId: 50, chapter: 4, verse: 6 },
  { bookId: 50, chapter: 4, verse: 7 },
  { bookId: 51, chapter: 3, verse: 23 },
  { bookId: 58, chapter: 11, verse: 1 },
  { bookId: 58, chapter: 13, verse: 8 },
  { bookId: 59, chapter: 1, verse: 5 },
  { bookId: 60, chapter: 5, verse: 7 },
  { bookId: 62, chapter: 4, verse: 19 },
  { bookId: 62, chapter: 1, verse: 9 },
  { bookId: 66, chapter: 21, verse: 4 },
  { bookId: 1, chapter: 1, verse: 1 },
  { bookId: 21, chapter: 3, verse: 1 },
  { bookId: 33, chapter: 6, verse: 8 },
  { bookId: 36, chapter: 3, verse: 17 },
];

// Index by local calendar day, independent of launch time and daylight saving.
export function dailyVerse(date: Date) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  return VERSES_OF_THE_DAY[day % VERSES_OF_THE_DAY.length];
}

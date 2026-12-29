import { dailyVerse } from '@/data/verses-of-the-day';

it('keeps the same verse through a local day and rotates at local midnight', () => {
  const first = dailyVerse(new Date(2026, 11, 31, 0, 0));
  expect(dailyVerse(new Date(2026, 11, 31, 23, 59))).toEqual(first);
  expect(dailyVerse(new Date(2027, 0, 1, 0, 0))).not.toEqual(first);
});

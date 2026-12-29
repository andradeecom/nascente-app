import { useReaderStore } from '@/stores/reader';

it('restores supported fonts and safely maps removed fonts without losing reading settings', () => {
  const merge = useReaderStore.persist.getOptions().merge;
  expect(merge).toBeDefined();
  const current = useReaderStore.getState();
  for (const [savedFont, expected] of [
    ['sans', 'ui'],
    ['serif', 'editorial'],
    ['serifAlt', 'editorial'],
    ['ui', 'ui'],
    ['editorial', 'editorial'],
  ]) {
    const restored = merge!({ font: savedFont, fontSize: 'xl', chapter: 7 }, current);
    expect(restored.font).toBe(expected);
    expect(restored.fontSize).toBe('xl');
    expect(restored.chapter).toBe(7);
  }
});

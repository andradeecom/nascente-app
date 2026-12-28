import { colors, highlights, highlightInk } from '@/theme/colors';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(text: string, background: string) {
  const a = luminance(text);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

it.each(['light', 'dark'] as const)('keeps %s Home actions and tab labels readable', (name) => {
  const palette = colors[name].semantic;
  for (const text of [palette.textPrimary, palette.textSecondary, palette.accent]) {
    expect(contrast(text, palette.bgPrimary)).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(palette.onAccent, palette.accent)).toBeGreaterThanOrEqual(4.5);
});

it.each(['light', 'dark'] as const)('keeps the %s accent legible on raised surfaces', (name) => {
  const { accent, bgSecondary, accentSubtle } = colors[name].semantic;
  for (const surface of [bgSecondary, accentSubtle]) {
    expect(contrast(accent, surface)).toBeGreaterThanOrEqual(4.5);
  }
});

it.each(Object.values(highlights))('keeps highlighted scripture readable on %s', (background) => {
  expect(contrast(highlightInk, background)).toBeGreaterThanOrEqual(4.5);
});

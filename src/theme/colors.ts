const light = {
  background: '#F9F7F2',
  foreground: '#121210',

  card: '#F1EDE4',
  cardForeground: '#121210',

  popover: '#FFFFFF',
  popoverForeground: '#121210',

  primary: '#B84A2E',
  primaryForeground: '#FFFFFF',

  secondary: '#F1EDE4',
  secondaryForeground: '#121210',

  muted: '#F1EDE4',
  mutedForeground: '#5C5A54',

  accent: '#F4E6E1',
  accentForeground: '#B84A2E',

  destructive: '#C0392B',
  destructiveForeground: '#FFFFFF',

  success: '#38523B',
  successForeground: '#FFFFFF',

  warning: '#D4A017',
  warningForeground: '#FFFFFF',

  info: '#3B6E8F',
  infoForeground: '#FFFFFF',

  border: '#D8D2C5',
  input: '#D8D2C5',
  ring: '#B84A2E',

  semantic: {
    bgPrimary: '#F9F7F2',
    outline: '#6E6B64',
    onAccent: '#FFFFFF',
    bgSecondary: '#F1EDE4',
    bgTertiary: '#D8D2C5',

    textPrimary: '#121210',
    textSecondary: '#5C5A54',
    textTertiary: '#6E6B64',

    accent: '#B4472C',
    accentSubtle: '#FAEFEB',

    danger: '#C0392B',
    warning: '#D4A017',
    info: '#3B6E8F',
  },
} as const;

const dark = {
  background: '#141311',
  foreground: '#F2EFE8',

  card: '#1C1A17',
  cardForeground: '#F2EFE8',

  popover: '#141311',
  popoverForeground: '#F2EFE8',

  primary: '#C47757',
  primaryForeground: '#121210',

  secondary: '#1C1A17',
  secondaryForeground: '#F2EFE8',

  muted: '#1C1A17',
  mutedForeground: '#A5A299',

  accent: '#24221F',
  accentForeground: '#C47757',

  destructive: '#E74C3C',
  destructiveForeground: '#141311',

  success: '#8AB08E',
  successForeground: '#141311',

  warning: '#F1C40F',
  warningForeground: '#141311',

  info: '#5A9EC4',
  infoForeground: '#141311',

  border: '#33302B',
  input: '#33302B',
  ring: '#C47757',

  semantic: {
    bgPrimary: '#141311',
    outline: '#8C887F',
    onAccent: '#121210',
    bgSecondary: '#1C1A17',
    bgTertiary: '#33302B',

    textPrimary: '#F2EFE8',
    textSecondary: '#A5A299',
    textTertiary: '#A5A299',

    accent: '#C47757',
    accentSubtle: '#24221F',

    danger: '#E74C3C',
    warning: '#F1C40F',
    info: '#5A9EC4',
  },
} as const;

export const colors = {
  light,
  dark,
} as const;

export const highlightInk = light.foreground;

export const highlights = {
  yellow: '#FFF59D',
  green: '#C8E6C9',
  blue: '#BBDEFB',
  pink: '#F8BBD0',
  purple: '#D1C4E9',
  orange: '#FFCC80',
} as const;

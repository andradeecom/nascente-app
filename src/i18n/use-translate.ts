import type { TranslateOptions } from 'i18n-js';
import { useLocaleStore } from '@/stores/locale';
import { i18n, type TxKeyPath } from './i18n';

export function useTranslate() {
  const locale = useLocaleStore((s) => s.locale);

  // Locale-keyed closure so React Compiler doesn't memoize translations across language switches.
  return (key: TxKeyPath, options?: TranslateOptions) => i18n.t(key, locale ? { locale, ...options } : options);
}

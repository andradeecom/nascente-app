import { TranslateOptions } from 'i18n-js';
import { i18n, TxKeyPath } from './i18n';

export function translate(key: TxKeyPath, options?: TranslateOptions): string {
  return i18n.t(key, options);
}

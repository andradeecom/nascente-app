import { useEffect } from 'react';
import { usePathname } from 'expo-router';
import { registerSuperProperties, screen } from '@/lib/posthog';
import { useAuthStore } from '@/stores/auth';
import { useLocaleStore } from '@/stores/locale';
import { useReaderStore } from '@/stores/reader';
import { useThemeStore } from '@/stores/theme';
import { useIsPro } from '@/hooks/use-profile';
import { i18n } from '@/i18n/i18n';

function normalizeScreenName(pathname: string): string {
  return pathname.replace(/^\/plans\/(?!create$)[^/]+/, '/plans/[planId]');
}

export function useAnalytics(): void {
  const pathname = usePathname();

  const isPro = useIsPro();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const locale = useLocaleStore((s) => s.locale);
  const translationId = useReaderStore((s) => s.translationId);
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    registerSuperProperties({
      is_pro: isPro,
      is_authenticated: isAuthenticated,
      app_locale: locale ?? i18n.locale,
      translation_id: translationId,
      theme,
    });
  }, [isPro, isAuthenticated, locale, translationId, theme]);

  useEffect(() => {
    if (!pathname) return;
    screen(normalizeScreenName(pathname));
  }, [pathname]);
}

import { apiOrigin } from '@/lib/api-config';
import { apiRequest, apiUserId } from '@/lib/api';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { i18n } from '@/i18n/i18n';
import { supabase } from '@/lib/supabase';
import { useReaderStore } from '@/stores/reader';
import { TRANSLATIONS, defaultTranslationForLocale } from '@/types/bible';
import { Locales } from '@/types';

type LocaleState = {
  locale: Locales | null;
  setLocale: (locale: Locales) => void;
};

function syncLocaleToUserMetadata(locale: Locales) {
  if (apiOrigin()) {
    const owner = apiUserId();
    if (owner) void apiRequest('/me', { method: 'PATCH', owner, body: { locale } }).catch(() => {});
    return;
  }
  void supabase.auth
    .getSession()
    .then(({ data }) => {
      if (!data.session) return;
      return supabase.auth.updateUser({ data: { locale } });
    })
    .catch(() => {});
}

function syncReaderTranslation(locale: Locales) {
  const { translationId } = useReaderStore.getState();

  if (TRANSLATIONS[translationId]?.lang === locale) return;

  const next = defaultTranslationForLocale(locale);
  if (next === translationId) return;

  // setState, not setTranslation: that would reset the reading position.
  useReaderStore.setState({ translationId: next });
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'pt',
      setLocale: (locale: Locales) => {
        set({ locale });
        i18n.locale = locale;
        syncLocaleToUserMetadata(locale);
        syncReaderTranslation(locale);
      },
    }),
    {
      name: 'nascente-locale',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.locale) {
          i18n.locale = state.locale;
        }
      },
    }
  )
);

import { apiOrigin } from '@/lib/api-config';
import { apiRequest, apiUserId } from '@/lib/api';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { i18n } from '@/i18n/i18n';
import { supabase } from '@/lib/supabase';
import { useReaderStore } from '@/stores/reader';
import { TRANSLATIONS, defaultTranslationForLocale } from '@/types/bible';
import { getLocales } from 'expo-localization';
import { LOCALE_OPTIONS, type Locales } from '@/types/locales';

const deviceLanguage = getLocales()[0]?.languageCode;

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

// Readers who finished onboarding without saving a language were reading in Portuguese.
const localeStorage = {
  async getItem(name: string) {
    const value = await AsyncStorage.getItem(name);
    if (value !== null) return value;
    const onboarding = await AsyncStorage.getItem('nascente-onboarding');
    if (!onboarding || !JSON.parse(onboarding).state?.hasCompleted) return null;
    return JSON.stringify({ state: { locale: 'pt' }, version: 0 });
  },
  setItem: (name: string, value: string) => AsyncStorage.setItem(name, value),
  removeItem: (name: string) => AsyncStorage.removeItem(name),
};

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: LOCALE_OPTIONS.find((code) => code === deviceLanguage) ?? 'pt',
      setLocale: (locale: Locales) => {
        set({ locale });
        i18n.locale = locale;
        syncLocaleToUserMetadata(locale);
        syncReaderTranslation(locale);
      },
    }),
    {
      name: 'nascente-locale',
      storage: createJSONStorage(() => localeStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.locale) {
          i18n.locale = state.locale;
        }
      },
    }
  )
);

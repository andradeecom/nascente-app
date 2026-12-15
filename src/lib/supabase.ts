import { apiOrigin } from '@/lib/api-config';
import 'react-native-url-polyfill/auto';
import { install } from 'react-native-quick-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

// Hermes has no crypto.subtle, which PKCE needs.
install();

export const AUTH_STORAGE_KEY = 'nascente-auth';

function createLegacyClient() {
  return createClient<Database>(
    process.env.EXPO_PUBLIC_SUPABASE_URL!,
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        storage: AsyncStorage,
        storageKey: AUTH_STORAGE_KEY,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
    }
  );
}
// Do not start a second auth session or refresh legacy tokens in API mode.
export const supabase = apiOrigin()
  ? new Proxy({} as ReturnType<typeof createLegacyClient>, {
      get() {
        throw new Error('Legacy client disabled');
      },
    })
  : createLegacyClient();

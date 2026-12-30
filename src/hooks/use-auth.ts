import { Platform } from 'react-native';
import { usePlanCatalogStore } from '@/stores/plan-catalog';
import { useReadingProgressStore } from '@/stores/reading-progress';
import { syncPostHogIdentity, useAuthStore } from '@/stores/auth';
import { capture } from '@/lib/posthog';
import { useLocaleStore } from '@/stores/locale';
import { useSyncMetaStore } from '@/services/sync/sync-meta';
import { useHighlightsStore } from '@/stores/highlights';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useNotesStore } from '@/stores/notes';
import { usePlanEnrollmentsStore } from '@/stores/plan-enrollments';
import { usePlanCompletionsStore } from '@/stores/plan-completions';
import { callDeleteAccount } from '@/services/delete-account';
import { type AppUser, type RegisterRequest } from '@/types/auth';
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const authKeys = {
  me: ['auth', 'me'] as const,
};

export function useLogin() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      return (await import('@/lib/api-auth')).login(email, password);
    },
    onSuccess: (user) => {
      setAuth(user);
      queryClient.setQueryData(authKeys.me, user);
      capture('signed_in', { method: 'email' });
    },
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async ({ email, password, firstName, lastName }: RegisterRequest) => {
      const locale = useLocaleStore.getState().locale ?? 'pt';
      return (await import('@/lib/api-auth')).register({ email, password, firstName, lastName }, locale);
    },
    onSuccess: ({ user, needsConfirmation }) => {
      capture('signed_up', { method: 'email', needs_confirmation: needsConfirmation });
      if (needsConfirmation) return;
      setAuth(user);
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

export function useGoogleLogin() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async () => {
      const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
      const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
      if (Platform.OS === 'ios' ? !iosClientId : !webClientId) throw new Error('GOOGLE_SIGN_IN_UNAVAILABLE');
      GoogleSignin.configure({ webClientId, iosClientId });
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      if (!isSuccessResponse(response)) {
        throw new Error('Google sign-in was cancelled');
      }

      const idToken = response.data.idToken;
      if (!idToken) {
        throw new Error('No ID token received from Google');
      }

      return (await import('@/lib/api-auth')).socialLogin('google', idToken);
    },
    onSuccess: (user) => {
      setAuth(user);
      queryClient.setQueryData(authKeys.me, user);
      capture('signed_in', { method: 'google' });
    },
  });
}

export function useAppleLogin() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async () => {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      const idToken = credential.identityToken;
      if (!idToken) {
        throw new Error('No ID token received from Apple');
      }

      return (await import('@/lib/api-auth')).socialLogin(
        'apple',
        idToken,
        [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ')
      );
    },
    onSuccess: (user) => {
      setAuth(user);
      queryClient.setQueryData(authKeys.me, user);
      capture('signed_in', { method: 'apple' });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: async ({
      firstName,
      lastName,
      profileImageUrl,
    }: {
      firstName: string;
      lastName: string;
      profileImageUrl?: string | null;
    }) => {
      const id = useAuthStore.getState().user?.id;
      if (!id) throw new Error('NO_SESSION');
      return (await import('@/lib/api-auth')).profile(id, { name: (firstName + ' ' + lastName).trim() });
    },
    onSuccess: (user) => {
      setAuth(user);
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email: string) => {
      const locale = useLocaleStore.getState().locale ?? 'pt';
      return (await import('@/lib/api-auth')).requestRecovery(email, locale);
    },
  });
}

export function useResetPassword(token?: string) {
  return useMutation({
    mutationFn: async (password: string) => {
      return (await import('@/lib/api-auth')).resetPassword(password, token);
    },
  });
}

export function useMe() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: authKeys.me,
    queryFn: async () => {
      const owner = useAuthStore.getState().user?.id;
      if (!owner) throw new Error('NO_SESSION');
      return (await import('@/lib/api-auth')).profile(owner);
    },
    enabled: isAuthenticated,
  });
}

export function useMockLogin() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((state) => state.setAuth);

  return async () => {
    const mockUser: AppUser = {
      id: 'mock-user-id',
      email: 'mock@example.com',
      firstName: 'Mock',
      lastName: 'User',
      profileImageUrl: null,
    };
    setAuth(mockUser);
    queryClient.setQueryData(authKeys.me, mockUser);
  };
}

export function useLogout() {
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  return async () => {
    const previousUserId = useAuthStore.getState().user?.id;

    clearAuth();
    queryClient.clear();
    if (previousUserId) useSyncMetaStore.getState().clearForUser(previousUserId);

    try {
      await (await import('@/lib/api-auth')).signOut();
    } catch {}

    capture('signed_out');
    syncPostHogIdentity(null);
  };
}

export function useDeleteAccount() {
  const logout = useLogout();

  return useMutation({
    mutationFn: async () => {
      const userId = useAuthStore.getState().user?.id;
      if (!userId) throw new Error('Not authenticated');

      await callDeleteAccount();
      useReadingProgressStore.getState().switchOwner(null, true);

      useHighlightsStore.getState().purgeUser(userId);
      useBookmarksStore.getState().purgeUser(userId);
      useNotesStore.getState().purgeUser(userId);
      usePlanCatalogStore.getState().purgeUser(userId);
      usePlanEnrollmentsStore.getState().purgeUser(userId);
      usePlanCompletionsStore.getState().purgeUser(userId);

      capture('account_deleted');

      await logout();
    },
  });
}

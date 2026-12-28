import { createAuthClient } from 'better-auth/client';
import { expoClient } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';
import { prefix, snapshotKey, remember, tierRevision } from './api-snapshot';
import { apiOrigin } from '@/lib/api-config';
import type { Locales } from '@/types/locales';
import { apiRequest, bindSession, apiUserId, ApiError, verifyProfile } from '@/lib/api';
import type { AppUser, RegisterRequest } from '@/types/auth';

function createClient() {
  const origin = apiOrigin();
  if (!origin) throw new Error('API_DISABLED');
  return createAuthClient({
    baseURL: origin,
    basePath: '/v1/auth',
    plugins: [expoClient({ scheme: 'nascenteapp', storage: SecureStore, storagePrefix: prefix() })],
    fetchOptions: { timeout: 12000 },
  });
}
let instance: ReturnType<typeof createClient> | undefined;
function auth() {
  return (instance ??= createClient());
}
function check<T>(result: { data: T; error?: { message?: string } | null }) {
  if (result.error) throw new Error(result.error.message ?? 'AUTH_FAILED');
  return result.data;
}
export async function requestRecovery(email: string, locale: Locales) {
  check(
    await auth().requestPasswordReset(
      { email, redirectTo: 'nascenteapp://reset-password?locale=' + locale },
      { headers: { 'Accept-Language': locale } }
    )
  );
}
export async function resetPassword(password: string, token?: string) {
  if (!token) throw new Error('MISSING_RESET_TOKEN');
  const result = await auth().resetPassword({ newPassword: password, token });
  if (result.error?.code === 'INVALID_TOKEN') throw new Error('INVALID_TOKEN');
  check(result);
  if (apiUserId()) {
    expire();
    await auth()
      .signOut()
      .catch(() => {});
  }
}

type Identity = { tier?: AppUser['tier']; id: string; email: string; name: string; avatar_url?: string | null };
function toUser(identity: Identity): AppUser {
  const [firstName, ...rest] = identity.name.trim().split(/\s+/);
  return {
    id: identity.id,
    tier: identity.tier,
    email: identity.email,
    firstName,
    lastName: rest.join(' '),
    profileImageUrl: identity.avatar_url ?? null,
  };
}
let expired: (() => void) | undefined;
let generation = 0;
async function forget() {
  generation++;
  bindSession(null);
  await SecureStore.deleteItemAsync(snapshotKey());
}
function expire() {
  void forget().catch(() => {});
  expired?.();
}
export async function profile(owner: string, patch?: { name?: string; locale?: Locales }): Promise<AppUser> {
  const revision = tierRevision();
  const row = await apiRequest<Identity>('/me', { owner, method: patch ? 'PATCH' : 'GET', body: patch });
  if (row.id !== owner) throw new Error('SESSION_CHANGED');
  const user = toUser(row);
  if (revision === tierRevision()) await remember(user);
  if (revision === tierRevision()) return user;
  // A PATCH already succeeded. Refresh its tier without resubmitting the edit.
  if (patch) return profile(owner);
  throw new Error('SESSION_CHANGED');
}
async function attach(identity: Identity, version: number) {
  const cookie = await auth().getCookie();
  if (!cookie || generation !== version) throw new Error('SESSION_CHANGED');
  const candidate = { id: identity.id, cookie };
  const row = await verifyProfile<Identity>(candidate);
  if (generation !== version || row.id !== identity.id) throw new Error('SESSION_CHANGED');
  bindSession(candidate, expire);
  return remember(toUser(row));
}
export async function restoreSession(onExpired: () => void) {
  expired = onExpired;
  const raw = await SecureStore.getItemAsync(snapshotKey());
  if (!raw || !(await auth().getCookie())) return null;
  return JSON.parse(raw) as AppUser;
}

// Reads can start from SecureStore. Only allow writes after verifying the cookie.
export async function reconnect(owner: string) {
  const version = generation;
  try {
    const result = await auth().getSession();
    if (version !== generation) return null;
    if (result.error) {
      if (result.error.status === 401) expire();
      return null;
    }
    if (result.data?.user.id !== owner) {
      expire();
      return null;
    }
    return await attach(result.data.user, version);
  } catch (error) {
    if (generation === version && error instanceof ApiError && error.status === 401) expire();
    return null;
  }
}
async function afterSignIn() {
  const version = ++generation;
  const session = check(await auth().getSession());
  if (!session) throw new Error('NO_SESSION');
  return attach(session.user, version);
}
export async function login(email: string, password: string) {
  const result = await auth().signIn.email({ email, password });
  if (result.error?.code === 'EMAIL_NOT_VERIFIED') throw new Error('EMAIL_NOT_VERIFIED');
  check(result);
  return afterSignIn();
}
export async function socialLogin(provider: 'apple' | 'google', token: string, name?: string) {
  check(await auth().signIn.social({ provider, idToken: { token } }));
  const user = await afterSignIn();
  return name ? profile(user.id, { name }) : user;
}
export async function register({ email, password, firstName, lastName }: RegisterRequest, locale: Locales) {
  const result = check(
    await auth().signUp.email(
      {
        email,
        password,
        name: (firstName + ' ' + lastName).trim(),
        callbackURL: 'nascenteapp://confirm-email?verified=true&locale=' + locale,
      },
      { headers: { 'Accept-Language': locale } }
    )
  );
  if (!result) throw new Error('SIGNUP_FAILED');
  if (!result.token) return { user: toUser(result.user), needsConfirmation: true };
  const current = await afterSignIn();
  return { user: await profile(current.id, { locale }), needsConfirmation: false };
}
export async function signOut() {
  await forget();
  await auth().signOut();
}

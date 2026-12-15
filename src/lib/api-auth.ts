import { createAuthClient } from 'better-auth/client';
import { expoClient } from '@better-auth/expo/client';
import * as SecureStore from 'expo-secure-store';
import { apiOrigin } from '@/lib/api-config';
import type { Locales } from '@/types/locales';
import { apiRequest, bindSession, apiUserId, ApiError } from '@/lib/api';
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
function prefix() {
  return 'nascente.v1.' + apiOrigin()?.replace(/[^a-zA-Z0-9._-]/g, '_');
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
  check(await auth().resetPassword({ newPassword: password, token }));
  if (apiUserId()) {
    expire();
    await auth()
      .signOut()
      .catch(() => {});
  }
}

type Identity = { id: string; email: string; name: string; avatar_url?: string | null };
function toUser(identity: Identity): AppUser {
  const [firstName, ...rest] = identity.name.trim().split(/\s+/);
  return {
    id: identity.id,
    email: identity.email,
    firstName,
    lastName: rest.join(' '),
    profileImageUrl: identity.avatar_url ?? null,
  };
}
let expired: (() => void) | undefined;
let generation = 0;
function snapshotKey() {
  return prefix() + '.user';
}
async function forget() {
  generation++;
  bindSession(null);
  await SecureStore.deleteItemAsync(snapshotKey());
}
function expire() {
  void forget().catch(() => {});
  expired?.();
}
async function remember(user: AppUser) {
  if (apiUserId() === user.id)
    await SecureStore.setItemAsync(snapshotKey(), JSON.stringify({ ...user, profileImageUrl: null }));
  return user;
}
export async function profile(owner: string, patch?: { name?: string; locale?: Locales }) {
  const row = await apiRequest<Identity>('/me', { owner, method: patch ? 'PATCH' : 'GET', body: patch });
  if (row.id !== owner) throw new Error('SESSION_CHANGED');
  return remember(toUser(row));
}
async function attach(identity: Identity, version: number) {
  const cookie = await auth().getCookie();
  if (!cookie || generation !== version) throw new Error('SESSION_CHANGED');
  bindSession({ id: identity.id, cookie }, expire);
  try {
    return await profile(identity.id);
  } catch (error) {
    if (apiUserId() !== identity.id || (error instanceof ApiError && error.status === 401)) throw error;
    return remember(toUser(identity));
  }
}
export async function restoreSession(onExpired: () => void) {
  expired = onExpired;
  const version = generation;
  const raw = await SecureStore.getItemAsync(snapshotKey());
  try {
    const result = await auth().getSession();
    if (result.error) throw new Error('SESSION_UNAVAILABLE');
    if (!result.data) {
      if (generation === version) await forget();
      return null;
    }
    return attach(result.data.user, version);
  } catch {
    if (raw && version === generation && (await auth().getCookie())) return JSON.parse(raw) as AppUser;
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
  check(await auth().signIn.email({ email, password }));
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

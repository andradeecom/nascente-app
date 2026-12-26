import * as SecureStore from 'expo-secure-store';
import { apiUserId } from './api';
import { apiOrigin } from './api-config';
import type { AppUser } from '@/types/auth';

export function prefix() {
  return 'nascente.v1.' + apiOrigin()?.replace(/[^a-zA-Z0-9._-]/g, '_');
}
export function snapshotKey() {
  return prefix() + '.user';
}
export async function remember(user: AppUser) {
  if (apiUserId() === user.id)
    await SecureStore.setItemAsync(snapshotKey(), JSON.stringify({ ...user, profileImageUrl: null }));
  return user;
}

// Ignore a foreground profile read started before the store transaction completed.
let revision = 0;
export function tierRevision() {
  return revision;
}

export function saveReconciledTier(user: AppUser) {
  revision++;
  return remember(user);
}

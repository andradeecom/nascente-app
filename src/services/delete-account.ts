import { apiRequest, apiUserId } from '@/lib/api';

export async function callDeleteAccount(): Promise<void> {
  await apiRequest('/me', { method: 'DELETE', owner: apiUserId() });
  return;
}

import { HotUpdater, insights } from '@hot-updater/react-native';
import { getPostHogClient } from '@/lib/posthog';

const baseURL = process.env.EXPO_PUBLIC_HOT_UPDATER_BASE_URL;
const clientApiKey = process.env.EXPO_PUBLIC_HOT_UPDATER_API_KEY;

function reportUpdateError(error: unknown) {
  console.warn('[OTA]', error);
  try {
    getPostHogClient()?.capture('ota_error', {
      message: error instanceof Error ? error.message : String(error),
      bundle_id: hotUpdater?.getBundleId() ?? 'unknown',
    });
  } catch {}
}

export const hotUpdater =
  baseURL && clientApiKey
    ? HotUpdater.init({
        baseURL,
        requestHeaders: { 'x-api-key': clientApiKey },
        onError: reportUpdateError,
        plugins: [insights()],
      })
    : undefined;

if (!hotUpdater) {
  console.warn('[OTA] Disabled — EXPO_PUBLIC_HOT_UPDATER_BASE_URL / _API_KEY not set.');
}

export async function checkForAppUpdate(): Promise<void> {
  if (__DEV__ || !hotUpdater) return;

  try {
    const update = await hotUpdater.checkForUpdate({ updateStrategy: 'fingerprint' });
    const posthog = getPostHogClient();
    posthog?.capture('ota_check_completed', {
      update_available: update != null,
      bundle_id: hotUpdater.getBundleId(),
    });
    if (!update) return;

    const staged = await update.updateBundle();
    posthog?.capture(staged ? 'ota_update_staged' : 'ota_update_failed', {
      bundle_id: hotUpdater.getBundleId(),
      force_update: update.shouldForceUpdate,
    });
    if (staged && update.shouldForceUpdate) {
      await hotUpdater.reload();
    }
  } catch (error) {
    reportUpdateError(error);
  }
}

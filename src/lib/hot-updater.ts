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

type CheckResult = 'development' | 'unavailable' | 'current' | 'staged' | 'failed';
let checking: Promise<CheckResult> | undefined;
export function pendingUpdateCheck() {
  return checking;
}

export function checkForAppUpdate(): Promise<CheckResult> {
  checking ??= performCheck().finally(() => {
    checking = undefined;
  });
  return checking;
}

async function performCheck(): Promise<CheckResult> {
  if (__DEV__) return 'development';
  if (!hotUpdater) return 'unavailable';

  try {
    // The SDK resolves null on both catalog errors and unchanged bundles.
    let failed = false;
    const update = await hotUpdater.checkForUpdate({
      updateStrategy: 'fingerprint',
      onError(error) {
        failed = true;
        reportUpdateError(error);
      },
    });
    if (failed) return 'failed';
    const posthog = getPostHogClient();
    posthog?.capture('ota_check_completed', {
      update_available: update != null,
      bundle_id: hotUpdater.getBundleId(),
    });
    if (!update) return 'current';

    const staged = await update.updateBundle();
    posthog?.capture(staged ? 'ota_update_staged' : 'ota_update_failed', {
      bundle_id: hotUpdater.getBundleId(),
      force_update: update.shouldForceUpdate,
    });
    if (staged && update.shouldForceUpdate) {
      await hotUpdater.reload();
    }
    return staged ? 'staged' : 'failed';
  } catch (error) {
    reportUpdateError(error);
    return 'failed';
  }
}

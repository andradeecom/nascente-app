import PostHog from 'posthog-react-native';
import type { LogAttributes } from 'posthog-react-native';
import type { AnalyticsEvent, AnalyticsEventMap, AnalyticsSuperProperties } from '@/types/analytics';

type EventProperties = NonNullable<Parameters<PostHog['screen']>[1]>;

const apiKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
const host = process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com';

let client: PostHog | null = null;

export function isPostHogConfigured(): boolean {
  return client !== null;
}

export function getPostHogClient(): PostHog | null {
  return client;
}

export function configurePostHog(): void {
  if (client || !apiKey) return;

  client = new PostHog(apiKey, {
    host,
    captureAppLifecycleEvents: true,
    // The SDK attaches the complete cold-start URL, including recovery tokens.
    before_send(event) {
      if (event?.properties) delete event.properties.url;
      return event;
    },

    enableSessionReplay: true,
    sessionReplayConfig: {
      maskAllTextInputs: true,
      maskAllImages: true,
      maskAllSandboxedViews: true,
      throttleDelayMs: 1000,
      captureLog: false,
      captureNetworkTelemetry: false,
    },

    errorTracking: {
      autocapture: {
        uncaughtExceptions: true,
        unhandledRejections: true,
        console: false,
        nativeCrashes: true,
      },
    },

    logs: {
      serviceName: 'nascente-app',
      environment: __DEV__ ? 'development' : 'production',
    },

    disabled: __DEV__,
  });
}

export function capture<E extends AnalyticsEvent>(
  event: E,
  ...[properties]: AnalyticsEventMap[E] extends Record<string, never> ? [] : [AnalyticsEventMap[E]]
): void {
  client?.capture(event, properties);
}

export function screen(name: string, properties?: EventProperties): void {
  client?.screen(name, properties);
}

export function identifyUser(userId: string): void {
  client?.identify(userId);
}

export function resetIdentity(): void {
  client?.reset();
}

export function registerSuperProperties(properties: AnalyticsSuperProperties): void {
  client?.register(properties);
}

export function captureError(error: unknown, properties?: EventProperties): void {
  client?.captureException(error, properties);
}

export const log = {
  info(message: string, attributes?: LogAttributes): void {
    client?.logger.info(message, attributes);
  },
  warn(message: string, attributes?: LogAttributes): void {
    client?.logger.warn(message, attributes);
  },
  error(message: string, attributes?: LogAttributes): void {
    client?.logger.error(message, attributes);
  },
};

import PostHog from 'posthog-react-native';

jest.mock('posthog-react-native', () => jest.fn());

it('strips the launch URL before lifecycle events leave the device', () => {
  Object.defineProperty(globalThis, '__DEV__', { value: false, configurable: true });
  const previous = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
  process.env.EXPO_PUBLIC_POSTHOG_API_KEY = 'test';
  try {
    const { configurePostHog } = jest.requireActual<typeof import('@/lib/posthog')>('@/lib/posthog');
    configurePostHog();
    const filter = jest.mocked(PostHog).mock.calls[0][1]?.before_send;
    if (typeof filter !== 'function') throw new Error('Missing lifecycle event filter');
    expect(
      filter({
        event: 'Application Opened',
        properties: { url: 'nascenteapp://reset-password?token=fixture', from_background: false },
      })
    ).toEqual({ event: 'Application Opened', properties: { from_background: false } });
  } finally {
    Reflect.deleteProperty(globalThis, '__DEV__');
    if (previous === undefined) delete process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
    else process.env.EXPO_PUBLIC_POSTHOG_API_KEY = previous;
  }
});

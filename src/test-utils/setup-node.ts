jest.mock('@/i18n/use-translate', () => ({
  useTranslate: () => (key: string) => key,
}));

jest.mock('@/lib/posthog', () => ({
  capture: jest.fn(),
  captureError: jest.fn(),
  identifyUser: jest.fn(),
  resetIdentity: jest.fn(),
  screen: jest.fn(),
  registerSuperProperties: jest.fn(),
  isPostHogConfigured: () => false,
  getPostHogClient: () => null,
  log: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

import { apiOrigin } from '../api-config';

const original = process.env.EXPO_PUBLIC_API_URL;
afterEach(() => {
  if (original === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = original;
});

it('uses the production API when no origin is configured', () => {
  delete process.env.EXPO_PUBLIC_API_URL;
  expect(apiOrigin()).toBe('https://api.nascente.app');
});

it('uses a configured API origin and rejects paths', () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test/';
  expect(apiOrigin()).toBe('https://api.example.test');
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test/v1';
  expect(() => apiOrigin()).toThrow('Invalid API origin');
});

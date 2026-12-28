import AsyncStorage from '@react-native-async-storage/async-storage';
import { readingStorage, useReadingSaved } from '@/stores/reading-storage';

jest.mock('@react-native-async-storage/async-storage', () => ({ setItem: jest.fn(), getItem: jest.fn() }));

it('only confirms the latest successful local write', async () => {
  const storage = readingStorage('reader');
  const first = Promise.withResolvers<void>();
  jest.mocked(AsyncStorage.setItem).mockReturnValueOnce(first.promise).mockRejectedValueOnce(new Error('full'));
  const pending = storage.setItem('reader', 'one');
  await storage.setItem('reader', 'two');
  first.resolve();
  await pending;
  expect(useReadingSaved.getState().reader).toBe(false);
  await storage.setItem('reader', 'three');
  expect(useReadingSaved.getState().reader).toBe(true);
});

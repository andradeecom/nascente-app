import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

type ReadingData = 'reader' | 'progress';
export const useReadingSaved = create<Record<ReadingData, boolean>>(() => ({ reader: false, progress: false }));

// Hydration alone does not confirm that the latest position or progress was written.
export function readingStorage(key: ReadingData) {
  let revision = 0;
  return {
    async getItem(name: string) {
      const value = await AsyncStorage.getItem(name);
      if (revision === 0 && value !== null) useReadingSaved.setState({ [key]: true });
      return value;
    },
    async setItem(name: string, value: string) {
      const write = ++revision;
      useReadingSaved.setState({ [key]: false });
      try {
        await AsyncStorage.setItem(name, value);
        if (write === revision) useReadingSaved.setState({ [key]: true });
      } catch {
        // Keep reading available in memory and leave the saved indicator hidden.
      }
    },
    removeItem(name: string) {
      revision++;
      useReadingSaved.setState({ [key]: false });
      return AsyncStorage.removeItem(name);
    },
  };
}

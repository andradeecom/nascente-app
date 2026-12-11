import { useEffect } from 'react';
import { checkForAppUpdate } from '@/lib/hot-updater';

export function useOtaUpdate(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    void checkForAppUpdate();
  }, [ready]);
}

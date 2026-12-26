import AsyncStorage from '@react-native-async-storage/async-storage';
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { apiOrigin } from '@/lib/api-config';
import { hotUpdater, checkForAppUpdate, pendingUpdateCheck } from '@/lib/hot-updater';
import { useRef, useState } from 'react';

export function useDeveloperSettings() {
  const [visible, setVisible] = useState(false);
  const taps = useRef({ count: 0, last: 0 });
  function tapVersion() {
    const now = Date.now();
    const count = now - taps.current.last > 1200 ? 1 : taps.current.count + 1;
    taps.current = { count: count === 7 ? 0 : count, last: now };
    if (count === 7) setVisible(true);
  }
  function close() {
    taps.current.count = 0;
    setVisible(false);
  }
  return { visible, tapVersion, close };
}

export function useQAControls() {
  const [cohort, setCohort] = useState(() => hotUpdater?.getCohort());
  const [status, setStatus] = useState<'cohortError' | 'checking' | Awaited<ReturnType<typeof checkForAppUpdate>>>();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const qa = /^qa-[a-f0-9]{20}$/.test(cohort ?? '');
  async function setQA(enabled: boolean) {
    if (!hotUpdater || !cohort || enabled === qa || pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus(undefined);
    try {
      await pendingUpdateCheck();
      const installation = hotUpdater.getInstallId();
      if (!installation) throw new Error('Missing installation');
      const key = 'ota-original-cohort:' + installation;
      if (enabled) {
        const hash = await digestStringAsync(CryptoDigestAlgorithm.SHA256, installation);
        await AsyncStorage.setItem(key, cohort);
        hotUpdater.setCohort('qa-' + hash.slice(0, 20));
      } else {
        const original = await AsyncStorage.getItem(key);
        if (!original) throw new Error('Missing original cohort');
        hotUpdater.setCohort(original);
      }
      setCohort(hotUpdater.getCohort());
    } catch {
      setStatus('cohortError');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function check() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus('checking');
    try {
      setStatus(await checkForAppUpdate());
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { backend: apiOrigin() ?? 'Supabase', cohort, qa, setQA, busy, status, check };
}

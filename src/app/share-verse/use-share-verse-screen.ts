import { useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { PixelRatio, Platform, type View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sharing from 'expo-sharing';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import { useTranslate } from '@/i18n';
import { capture } from '@/lib/posthog';
import { buildShareCard, parseShareParams, SHARE_PRESETS } from '@/lib/verse-share';
import { getBookName, getVerses } from '@/services/bible';

type Preset = keyof typeof SHARE_PRESETS;
const PRESET_KEY = 'verse-share-preset';

export default function useShareVerseScreen() {
  const raw = useLocalSearchParams();
  const router = useRouter();
  const params = parseShareParams(raw);
  const translationId = params?.translationId;
  const bookId = params?.bookId;
  const chapter = params?.chapter;
  const verseStart = params?.verseStart;
  const verseEnd = params?.verseEnd;
  const source = params?.source;
  const requestKey = params ? JSON.stringify([translationId, bookId, chapter, verseStart, verseEnd, source]) : null;
  const translate = useTranslate();
  const [loaded, setLoaded] = useState<{ key: string; card: ReturnType<typeof buildShareCard> } | null>(null);
  const [preset, setPreset] = useState<Preset>('forest');
  const [fitResult, setFitResult] = useState<{
    card: NonNullable<ReturnType<typeof buildShareCard>>;
    fits: boolean;
  } | null>(null);
  const [layoutCard, setLayoutCard] = useState<NonNullable<ReturnType<typeof buildShareCard>> | null>(null);
  const [busy, setBusy] = useState(false);
  const [failedRequest, setFailedRequest] = useState<string | null>(null);
  const [sharingAvailable, setSharingAvailable] = useState<boolean | null>(Platform.OS === 'web' ? false : null);
  const busyRef = useRef(false);
  const presetChosen = useRef(false);
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const card = requestKey && loaded?.key === requestKey ? loaded.card : null;
  const loadState = !requestKey ? 'error' : loaded?.key !== requestKey ? 'loading' : card ? 'ready' : 'error';
  const fits = !!card && fitResult?.card === card && fitResult.fits;
  const laidOut = !!card && layoutCard === card;
  const canShare = sharingAvailable === true && !!card && fits && laidOut && !busy;
  const current = useRef<{ key: string | null; card: typeof card; fits: boolean; laidOut: boolean; mounted: boolean }>({
    key: null,
    card: null,
    fits: false,
    laidOut: false,
    mounted: false,
  });

  useLayoutEffect(() => {
    current.current = { key: requestKey, card, fits, laidOut, mounted: true };
  });
  useLayoutEffect(
    () => () => {
      current.current.mounted = false;
    },
    []
  );

  function setFits(value: boolean) {
    if (card) setFitResult({ card, fits: value });
  }
  function setLaidOut() {
    if (card) setLayoutCard(card);
  }

  useEffect(() => {
    let active = true;
    if (Platform.OS !== 'web') {
      void Sharing.isAvailableAsync()
        .then((available) => {
          if (active) setSharingAvailable(available);
        })
        .catch(() => {
          if (active) setSharingAvailable(false);
        });
    }
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    void AsyncStorage.getItem(PRESET_KEY)
      .then((value) => {
        if (!presetChosen.current && value && Object.prototype.hasOwnProperty.call(SHARE_PRESETS, value))
          setPreset(value as Preset);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!requestKey || !translationId || !bookId || !chapter || !verseStart || !verseEnd || !source) return;
    const request = { translationId, bookId, chapter, verseStart, verseEnd, source };
    let active = true;
    capture('verse_share_opened', {
      source,
      book_id: bookId,
      chapter,
      verse_count: verseEnd - verseStart + 1,
    });
    Promise.all([getBookName(translationId, bookId), getVerses(translationId, bookId, chapter)])
      .then(([name, verses]) => {
        if (active) {
          setLoaded({ key: requestKey, card: buildShareCard(request, name, verses) });
        }
      })
      .catch(() => {
        if (active) setLoaded({ key: requestKey, card: null });
      });
    return () => {
      active = false;
    };
  }, [requestKey, translationId, bookId, chapter, verseStart, verseEnd, source]);

  function choosePreset(value: Preset) {
    if (busyRef.current) return;
    presetChosen.current = true;
    setPreset(value);
    void AsyncStorage.setItem(PRESET_KEY, value).catch(() => {});
    capture('verse_share_preset_changed', { preset: value });
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/reader');
  }

  async function run() {
    if (!sharingAvailable) return;
    if (!card || !params || !fits || !laidOut || !cardRef.current || busyRef.current) return;
    const view = cardRef.current;
    const eligible = () =>
      current.current.mounted &&
      current.current.key === requestKey &&
      current.current.card === card &&
      current.current.fits &&
      current.current.laidOut &&
      cardRef.current === view;
    busyRef.current = true;
    setBusy(true);
    setFailedRequest(null);
    let rawPath: string | undefined;
    let reason: 'capture_failed' | 'unavailable' | 'unknown' = 'unknown';
    try {
      if (!(await Sharing.isAvailableAsync())) {
        reason = 'unavailable';
        throw new Error(reason);
      }
      if (!eligible()) return;
      reason = 'capture_failed';
      const ratio = Platform.OS === 'ios' ? PixelRatio.get() : 1;
      rawPath = await captureRef(view, { format: 'png', result: 'tmpfile', width: 1080 / ratio, height: 1920 / ratio });
      if (!eligible()) return;
      const uri = rawPath.startsWith('file://') ? rawPath : `file://${rawPath}`;
      reason = 'unknown';
      const event = { source: params.source, preset, verse_count: params.verseEnd - params.verseStart + 1 };
      await Sharing.shareAsync(uri, { mimeType: 'image/png' });
      capture('verse_share_sheet_opened', event);
    } catch {
      if (current.current.mounted && current.current.key === requestKey) {
        if (reason === 'unavailable') setSharingAvailable(false);
        else setFailedRequest(requestKey);
      }
      capture('verse_share_failed', { action: 'share', reason });
    } finally {
      try {
        if (rawPath) releaseCapture(rawPath);
      } catch {
        // Cleanup failure must not mask the export result or leave the lock held.
      }
      busyRef.current = false;
      if (current.current.mounted) setBusy(false);
    }
  }
  return {
    card,
    cardRef,
    preset,
    choosePreset,
    fits,
    fitKnown: !!card && fitResult?.card === card,
    setFits,
    laidOut,
    setLaidOut,
    busy,
    canShare,
    sharingAvailable,
    exportError: failedRequest != null && failedRequest === requestKey ? translate('verseShare.error') : null,
    loadState,
    requestKey,
    goBack,
    share: run,
  };
}

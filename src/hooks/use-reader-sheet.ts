import { useCallback, useLayoutEffect, useRef } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';

export function useReaderSheet(visible: boolean, afterDismiss?: () => void, afterOpen?: () => void) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const phase = useRef<'closed' | 'opening' | 'open' | 'close-after-open' | 'closing'>('closed');
  const dismissCallback = useRef(afterDismiss);

  useLayoutEffect(() => {
    dismissCallback.current = afterDismiss;
  }, [afterDismiss]);

  const dismiss = useCallback(() => {
    if (phase.current === 'opening') {
      // Gorhom queues presentation. It needs to mount before it can dismiss the sheet.
      phase.current = 'close-after-open';
      return;
    }
    if (phase.current !== 'open') return;
    phase.current = 'closing';
    sheetRef.current?.dismiss();
  }, []);

  const onChange = (index: number) => {
    if (index < 0) return;
    const previous = phase.current;
    if (previous !== 'opening' && previous !== 'close-after-open') return;
    phase.current = 'open';
    if (previous === 'close-after-open') dismiss();
    else afterOpen?.();
  };

  const onDismiss = useCallback(() => {
    phase.current = 'closed';
    dismissCallback.current?.();
  }, []);

  useFocusEffect(
    useCallback(() => {
      const sheet = sheetRef.current;
      if (!visible || !sheet) return;

      let scheduled = true;
      const frame = requestAnimationFrame(() => {
        scheduled = false;
        phase.current = 'opening';
        sheet.present();
      });
      const dismissScheduledOrOpen = () => {
        if (scheduled) {
          scheduled = false;
          cancelAnimationFrame(frame);
          onDismiss();
        } else {
          dismiss();
        }
      };
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        dismissScheduledOrOpen();
        return true;
      });

      return () => {
        back.remove();
        dismissScheduledOrOpen();
      };
    }, [dismiss, onDismiss, visible])
  );

  return { sheetRef, dismiss, onChange, onDismiss };
}

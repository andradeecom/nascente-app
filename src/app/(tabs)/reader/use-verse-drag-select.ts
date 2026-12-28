import { useCallback, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import type { FlashListRef } from '@shopify/flash-list';
import { verseIndexAtOffset } from '@/lib/verse-range';
import type { Verse } from '@/types/bible';

const LONG_PRESS_MS = 350;
const EDGE_ZONE = 72;
const MAX_STEP = 14;
const FAIL_DISTANCE = 15;

type Params = {
  verses: Verse[] | undefined;
  onSelectStart: (verse: number) => void;
  onSelectUpdate: (verse: number) => void;
  onSelectEnd: () => void;
};

export default function useVerseDragSelect({ verses, onSelectStart, onSelectUpdate, onSelectEnd }: Params) {
  const listRef = useRef<FlashListRef<Verse>>(null);
  const scrollOffsetRef = useRef(0);
  const listHeightRef = useRef(0);
  const touchYRef = useRef(0);
  const selectingRef = useRef(false);
  const rafRef = useRef<ReturnType<typeof requestAnimationFrame> | null>(null);
  const [selecting, setSelecting] = useState(false);

  const verseAtTouch = useCallback(
    (yInList: number, starting = false): number | null => {
      const list = listRef.current;
      const count = verses?.length ?? 0;
      if (!list || count === 0) return null;
      const y = scrollOffsetRef.current + yInList - list.getFirstItemOffset();
      const layouts: { index: number; y: number; height: number }[] = [];
      for (let i = 0; i < count; i += 1) {
        const layout = list.getLayout(i);
        if (layout) layouts.push({ index: i, y: layout.y, height: layout.height });
      }
      if (starting && !layouts.some((layout) => y >= layout.y && y < layout.y + layout.height)) return null;
      const index = verseIndexAtOffset(layouts, y);
      return index != null ? (verses?.[index]?.verse ?? null) : null;
    },
    [verses]
  );

  const stopAutoScroll = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const autoScrollTick = useCallback(
    function tick() {
      const y = touchYRef.current;
      const height = listHeightRef.current;
      let step = 0;
      if (y < EDGE_ZONE) {
        step = -MAX_STEP * (1 - Math.max(0, y) / EDGE_ZONE);
      } else if (height > 0 && y > height - EDGE_ZONE) {
        step = MAX_STEP * (1 - (height - y) / EDGE_ZONE);
      }
      if (step !== 0) {
        const next = Math.max(0, scrollOffsetRef.current + step);
        listRef.current?.scrollToOffset({ offset: next, animated: false });
        scrollOffsetRef.current = next;
        const verse = verseAtTouch(y);
        if (verse != null) onSelectUpdate(verse);
      }
      rafRef.current = requestAnimationFrame(tick);
    },
    [onSelectUpdate, verseAtTouch]
  );

  const handlePanStart = useCallback(
    (e: { y: number }) => {
      scrollOffsetRef.current = listRef.current?.getAbsoluteLastScrollOffset() ?? 0;
      const anchor = verseAtTouch(e.y, true);
      if (anchor == null) return;
      selectingRef.current = true;
      setSelecting(true);
      touchYRef.current = e.y;
      onSelectStart(anchor);
      rafRef.current = requestAnimationFrame(autoScrollTick);
    },
    [verseAtTouch, onSelectStart, autoScrollTick]
  );

  const handlePanUpdate = useCallback(
    (e: { y: number }) => {
      if (!selectingRef.current) return;
      touchYRef.current = e.y;
      const verse = verseAtTouch(e.y);
      if (verse != null) onSelectUpdate(verse);
    },
    [verseAtTouch, onSelectUpdate]
  );

  const handlePanFinalize = useCallback(() => {
    stopAutoScroll();
    setSelecting(false);
    if (selectingRef.current) {
      selectingRef.current = false;
      onSelectEnd();
    }
  }, [stopAutoScroll, onSelectEnd]);

  const gesture = useMemo(() => {
    const pan = Gesture.Pan()
      .runOnJS(true)
      .activateAfterLongPress(LONG_PRESS_MS)
      .maxPointers(1)
      .failOffsetY([-FAIL_DISTANCE, FAIL_DISTANCE])
      .failOffsetX([-FAIL_DISTANCE, FAIL_DISTANCE])
      .onStart(handlePanStart)
      .onUpdate(handlePanUpdate)
      .onFinalize(handlePanFinalize);

    return Gesture.Simultaneous(pan, Gesture.Native());
  }, [handlePanStart, handlePanUpdate, handlePanFinalize]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const onListLayout = useCallback((e: LayoutChangeEvent) => {
    listHeightRef.current = e.nativeEvent.layout.height;
  }, []);

  return { listRef, gesture, onScroll, onListLayout, selecting };
}

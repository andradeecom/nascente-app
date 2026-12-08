import { useCallback, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import type { FlashListRef } from '@shopify/flash-list';
import { verseIndexAtOffset } from '@/lib/verse-range';
import type { Verse } from '@/types/bible';

/** Long-press duration that arms the drag-selection pan. */
const LONG_PRESS_MS = 350;
/** Distance from the list's top/bottom edge where auto-scroll kicks in (px). */
const EDGE_ZONE = 72;
/** Max auto-scroll step per animation frame when the finger is at the edge (px). */
const MAX_STEP = 14;
/** Finger travel before activation that means "this is a scroll, not a select". */
const FAIL_DISTANCE = 15;

type Params = {
  /** Pan gesture is only wired for Pro users (non-Pro verses are inert). */
  isPro: boolean;
  /** Verse list rows in display order — index i maps to verses[i].verse. */
  verses: Verse[] | undefined;
  onSelectStart: (verse: number) => void;
  onSelectUpdate: (verse: number) => void;
  onSelectEnd: () => void;
};

/**
 * Long-press-and-drag multi-verse selection over the Reader's FlashList.
 *
 * A `Gesture.Pan().activateAfterLongPress` activates 350ms after touchdown —
 * only if the finger hasn't moved past `FAIL_DISTANCE`, so ordinary scrolling
 * always wins. `Gesture.Native()` in the same `GestureDetector` is what makes
 * the FlashList's inner ScrollView yield: when the pan activates, the native
 * scroll gesture is interrupted mid-flick.
 *
 * Everything runs on the JS thread (`runOnJS`): hit-testing needs imperative
 * `listRef.getLayout` calls and selection updates are at most one per row
 * crossed, so the frame cost is trivial and no shared values are read in
 * render.
 *
 * Auto-scroll: while the finger sits inside `EDGE_ZONE` px of the list's top
 * or bottom edge, a rAF loop nudges `scrollToOffset` and re-runs the hit test,
 * so the selection keeps growing past the viewport.
 */
export default function useVerseDragSelect({ isPro, verses, onSelectStart, onSelectUpdate, onSelectEnd }: Params) {
  const listRef = useRef<FlashListRef<Verse>>(null);
  const scrollOffsetRef = useRef(0);
  const listHeightRef = useRef(0);
  const touchYRef = useRef(0);
  const selectingRef = useRef(false);
  const rafRef = useRef<ReturnType<typeof requestAnimationFrame> | null>(null);
  // State counterpart of `selectingRef`, for `scrollEnabled={!selecting}` —
  // flipping scrollEnabled mid-gesture is what actually stops the list's
  // native scroll when the pan activates (the Native gesture below can't be
  // relied on: it binds to the wrapped View, not the inner ScrollView).
  const [selecting, setSelecting] = useState(false);

  const verseAtTouch = useCallback(
    (yInList: number): number | null => {
      const count = verses?.length ?? 0;
      if (count === 0) return null;
      const layouts: { index: number; y: number; height: number }[] = [];
      for (let i = 0; i < count; i += 1) {
        const layout = listRef.current?.getLayout(i);
        if (layout) layouts.push({ index: i, y: layout.y, height: layout.height });
      }
      const index = verseIndexAtOffset(layouts, scrollOffsetRef.current + yInList);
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

  // Named function expression: `tick` refers to itself inside its own body
  // without a TDZ self-reference.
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
        scrollOffsetRef.current = next; // onScroll corrects this right after
        const verse = verseAtTouch(y);
        if (verse != null) onSelectUpdate(verse);
      }
      rafRef.current = requestAnimationFrame(tick);
    },
    [onSelectUpdate, verseAtTouch]
  );

  // Standalone callbacks (rather than inline arrows inside the useMemo) — the
  // react-hooks/refs rule can't tell a closure passed to `.onStart` executes
  // later, so callbacks defined via useCallback are the lint-clean shape.
  const handlePanStart = useCallback(
    (e: { y: number }) => {
      selectingRef.current = true;
      setSelecting(true);
      touchYRef.current = e.y;
      const anchor = verseAtTouch(e.y);
      if (anchor != null) onSelectStart(anchor);
      rafRef.current = requestAnimationFrame(autoScrollTick);
    },
    [verseAtTouch, onSelectStart, autoScrollTick]
  );

  const handlePanUpdate = useCallback(
    (e: { y: number }) => {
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
      .enabled(isPro)
      .activateAfterLongPress(LONG_PRESS_MS)
      .maxPointers(1)
      .failOffsetY([-FAIL_DISTANCE, FAIL_DISTANCE])
      .failOffsetX([-FAIL_DISTANCE, FAIL_DISTANCE])
      .onStart(handlePanStart)
      .onUpdate(handlePanUpdate)
      .onFinalize(handlePanFinalize);

    // The Native gesture is best-effort backup for scroll interruption — the
    // real stop is `scrollEnabled={!selecting}` on the list (see above).
    return Gesture.Simultaneous(pan, Gesture.Native());
  }, [isPro, handlePanStart, handlePanUpdate, handlePanFinalize]);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
  }, []);

  const onListLayout = useCallback((e: LayoutChangeEvent) => {
    listHeightRef.current = e.nativeEvent.layout.height;
  }, []);

  return { listRef, gesture, onScroll, onListLayout, selecting };
}

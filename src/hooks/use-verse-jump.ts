import { useCallback, useEffect } from 'react';
import { useFocusEffect } from 'expo-router';
import { useVerseJump } from '@/stores/verse-jump';
import type { Verse } from '@/types/bible';

export function useVerseJumpTarget(bookId: number, chapter: number, verses?: Verse[]) {
  const { request, revision } = useVerseJump();
  const matches = request?.bookId === bookId && request.chapter === chapter;
  const index = matches ? verses?.findIndex((item) => item.verse === request.verse) : undefined;

  useFocusEffect(
    useCallback(
      () => () => {
        useVerseJump.setState({ request: null });
      },
      []
    )
  );

  useEffect(() => {
    if (!request || index === undefined) return;
    const timer = setTimeout(() => {
      if (useVerseJump.getState().revision === revision) useVerseJump.setState({ request: null });
    }, 2500);
    return () => clearTimeout(timer);
  }, [request, revision, index]);

  return {
    revision,
    initialScrollIndex: index !== undefined && index >= 0 ? index : undefined,
    range: matches ? { start: request.verse, end: request.verse } : null,
  };
}

import { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import type { UseQueryResult } from '@tanstack/react-query';

export function useRefetchOnFocus(...queries: Pick<UseQueryResult, 'refetch' | 'isStale'>[]): void {
  const ref = useRef(queries);
  useEffect(() => {
    ref.current = queries;
  });

  useFocusEffect(
    useCallback(() => {
      for (const query of ref.current) {
        if (query.isStale) void query.refetch();
      }
    }, [])
  );
}

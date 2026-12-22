import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import api, { errorMessage } from './services/api';

/** Loads `path` when the screen opens and each time it comes back into view. */
export function useApi<T>(path: string | null, options: { refetchOnFocus?: boolean } = {}) {
  const { refetchOnFocus = true } = options;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [refreshing, setRefreshing] = useState(false);
  const loadedOnce = useRef(false);

  const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
    if (!path) return;
    if (mode === 'initial') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    try {
      const res = await api.get<T>(path);
      setData(res.data);
      setError(null);
    } catch (e) {
      setError(errorMessage(e, 'Could not load this. Pull down to try again.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
      loadedOnce.current = true;
    }
  }, [path]);

  useEffect(() => {
    loadedOnce.current = false;
    void load('initial');
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      if (refetchOnFocus && loadedOnce.current) void load('silent');
    }, [load, refetchOnFocus]),
  );

  return { data, setData, error, loading, refreshing, reload: () => load('initial'), refresh: () => load('refresh') };
}

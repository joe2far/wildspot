'use client';

import useSWR from 'swr';
import { Observation, ObservationQuery, ObservationsResponse } from '@/types';
import { describeError, loadObservations } from '@/lib/data';
import { normalizeObservationQuery } from '@/lib/sources/inaturalist';

interface UseObservationsReturn {
  observations: Observation[];
  total: number;
  /** Observations hidden because they were not openly licensed. */
  excluded: number;
  isLoading: boolean;
  /** User-facing error message, or null. */
  error: string | null;
  retry: () => void;
}

/**
 * Fetch observations for a (debounced) map position. The query is normalised
 * (coordinates rounded to ~1 km) so nearby positions share cache entries.
 */
export function useObservations(query: ObservationQuery): UseObservationsReturn {
  const normalized = normalizeObservationQuery(query);
  const key = normalized ? ['observations', JSON.stringify(normalized)] : null;

  const { data, error, isLoading, mutate } = useSWR<ObservationsResponse>(
    key,
    () => loadObservations(normalized!),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 60_000,
      keepPreviousData: true,
      // The client already retries 429s with back-off; avoid stacking retries.
      shouldRetryOnError: false,
    }
  );

  return {
    observations: data?.observations ?? [],
    total: data?.total ?? 0,
    excluded: data?.excluded ?? 0,
    isLoading,
    error: error ? describeError(error) : null,
    retry: () => void mutate(),
  };
}

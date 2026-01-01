'use client';

import useSWR from 'swr';
import { Observation, ObservationsResponse } from '@/types';

interface UseObservationsParams {
  lat: number;
  lng: number;
  radius?: number;
  kingdom?: string;
  taxonClass?: string;
  taxonId?: number;
  verified?: boolean;
  recent?: boolean;
  limit?: number;
}

interface UseObservationsReturn {
  observations: Observation[];
  total: number;
  isLoading: boolean;
  error: Error | null;
  mutate: () => void;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

/**
 * Hook to fetch observations from the API
 */
export function useObservations(
  params: UseObservationsParams
): UseObservationsReturn {
  // Build query string
  const queryParams = new URLSearchParams({
    lat: params.lat.toString(),
    lng: params.lng.toString(),
    radius: (params.radius || 10).toString(),
  });

  if (params.kingdom) queryParams.append('kingdom', params.kingdom);
  if (params.taxonClass) queryParams.append('class', params.taxonClass);
  if (params.taxonId) queryParams.append('taxonId', params.taxonId.toString());
  if (params.verified) queryParams.append('verified', 'true');
  if (params.recent) queryParams.append('recent', 'true');
  if (params.limit) queryParams.append('limit', params.limit.toString());

  const url = `/api/observations?${queryParams}`;

  // Fetch data with SWR
  const { data, error, mutate } = useSWR<ObservationsResponse>(
    params.lat && params.lng ? url : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000, // 1 minute
    }
  );

  return {
    observations: data?.observations || [],
    total: data?.total || 0,
    isLoading: !error && !data,
    error: error || null,
    mutate,
  };
}

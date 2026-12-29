/**
 * Browser-side data access. Chooses between:
 * - 'direct': call api.inaturalist.org from the browser (static export /
 *   GitHub Pages). Throttling, caching and licence filtering run in the tab.
 * - 'proxy':  call this app's /api/* routes (server build / Railway), which
 *   use the same client server-side with an identifying User-Agent and a
 *   cache shared by all visitors.
 */
import { Observation, ObservationQuery, ObservationsResponse, SearchResult } from '@/types';
import { BASE_PATH, DATA_MODE } from '@/lib/config';
import { InatApiError, InatRateLimitError, DailyBudgetExceededError } from '@/lib/inat/client';
import {
  fetchObservation,
  fetchObservations,
  normalizeObservationQuery,
  searchTaxa,
} from '@/lib/sources/inaturalist';

export { InatApiError, InatRateLimitError, DailyBudgetExceededError };

async function getProxyJson<T>(path: string, params: Record<string, string | number | boolean | undefined>): Promise<T> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '' && value !== false) search.append(key, String(value));
  }
  const response = await fetch(`${BASE_PATH}${path}?${search}`, { headers: { Accept: 'application/json' } });
  if (response.status === 429) throw new InatRateLimitError();
  if (!response.ok) {
    let message = `Request failed (HTTP ${response.status})`;
    try {
      const body = await response.json();
      if (body && typeof body.error === 'string') message = body.error;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new InatApiError(message, response.status);
  }
  return (await response.json()) as T;
}

export async function loadObservations(query: ObservationQuery): Promise<ObservationsResponse> {
  if (DATA_MODE === 'direct') return fetchObservations(query);
  const q = normalizeObservationQuery(query);
  if (!q) throw new Error('Invalid location');
  return getProxyJson<ObservationsResponse>('/api/observations', {
    lat: q.lat,
    lng: q.lng,
    radius: q.radius,
    iconic_taxa: q.iconicTaxa,
    taxon_id: q.taxonId,
    verified: q.verifiedOnly,
    recent: q.recentOnly,
    limit: q.limit,
  });
}

export async function loadObservation(id: number): Promise<Observation | null> {
  if (DATA_MODE === 'direct') return fetchObservation(id);
  const body = await getProxyJson<{ observation: Observation | null }>('/api/observation', { id });
  return body.observation;
}

export async function loadSearch(query: string): Promise<SearchResult[]> {
  if (DATA_MODE === 'direct') return searchTaxa(query);
  const body = await getProxyJson<{ results: SearchResult[] }>('/api/search', { q: query });
  return body.results;
}

/** Human-readable message for an error from any of the loaders. */
export function describeError(error: unknown): string {
  if (error instanceof InatRateLimitError) return error.message;
  if (error instanceof DailyBudgetExceededError) return error.message;
  if (error instanceof InatApiError) return `iNaturalist could not be reached (${error.message}).`;
  if (error instanceof TypeError) return 'Network error: could not reach iNaturalist. Check your connection and try again.';
  if (error instanceof Error) return error.message;
  return 'Something went wrong loading data from iNaturalist.';
}

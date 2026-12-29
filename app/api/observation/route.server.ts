import { NextRequest } from 'next/server';
import { fetchObservation } from '@/lib/sources/inaturalist';
import { InatApiError } from '@/lib/inat/client';
import { jsonError, jsonOk, upstreamError } from '@/lib/server/api-response';

// Server (proxy) mode only. Returns { observation: null } when the
// observation is missing or not openly licensed.
export async function GET(request: NextRequest) {
  const id = Number(request.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) return jsonError('Invalid observation id', 400);

  try {
    return jsonOk({ observation: await fetchObservation(id) });
  } catch (error) {
    if (error instanceof InatApiError && error.status === 404) return jsonOk({ observation: null });
    return upstreamError('api/observation', error);
  }
}

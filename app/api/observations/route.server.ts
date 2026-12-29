import { NextRequest } from 'next/server';
import { fetchObservations, normalizeObservationQuery } from '@/lib/sources/inaturalist';
import { parseBoolean } from '@/lib/utils';
import { jsonError, jsonOk, upstreamError } from '@/lib/server/api-response';

// Server (proxy) mode only: this file is excluded from the static export via pageExtensions.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const optionalInt = (name: string) => {
    const value = params.get(name);
    return value ? Number.parseInt(value, 10) : undefined;
  };

  const query = normalizeObservationQuery({
    lat: Number.parseFloat(params.get('lat') ?? ''),
    lng: Number.parseFloat(params.get('lng') ?? ''),
    radius: Number.parseFloat(params.get('radius') ?? '10'),
    iconicTaxa: params.get('iconic_taxa') ?? undefined,
    taxonId: optionalInt('taxon_id'),
    verifiedOnly: parseBoolean(params.get('verified')),
    recentOnly: parseBoolean(params.get('recent')),
    limit: optionalInt('limit'),
  });
  if (!query) return jsonError('Valid lat and lng parameters are required', 400);

  try {
    return jsonOk(await fetchObservations(query));
  } catch (error) {
    return upstreamError('api/observations', error);
  }
}

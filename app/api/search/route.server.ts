import { NextRequest } from 'next/server';
import { searchTaxa } from '@/lib/sources/inaturalist';
import { jsonOk, upstreamError } from '@/lib/server/api-response';

// Server (proxy) mode only.
export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 100);
  if (query.trim().length < 2) return jsonOk({ results: [] });

  try {
    return jsonOk({ results: await searchTaxa(query) });
  } catch (error) {
    return upstreamError('api/search', error);
  }
}

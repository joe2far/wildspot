import { NextRequest } from 'next/server';
import { fetchSpecies } from '@/lib/sources/inaturalist';
import { jsonError, jsonOk, upstreamError } from '@/lib/server/api-response';

// Server (proxy) mode only.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ taxonId: string }> }
) {
  const taxonId = Number((await params).taxonId);
  if (!Number.isInteger(taxonId) || taxonId <= 0) return jsonError('Invalid taxon ID', 400);

  try {
    const species = await fetchSpecies(taxonId);
    return species ? jsonOk(species) : jsonError('Species not found', 404);
  } catch (error) {
    return upstreamError('api/species', error);
  }
}

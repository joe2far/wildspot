import { NextRequest, NextResponse } from 'next/server';
import { getSpeciesInfo } from '@/lib/sources/inaturalist';
import { getCachedOrFetch } from '@/lib/cache';
import { CACHE_TTL } from '@/lib/constants';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taxonId: string }> }
) {
  const { taxonId: taxonIdStr } = await params;
  const taxonId = parseInt(taxonIdStr);

  // Validate taxon ID
  if (isNaN(taxonId) || taxonId <= 0) {
    return NextResponse.json(
      { error: 'Invalid taxon ID' },
      { status: 400 }
    );
  }

  const cacheKey = `species:${taxonId}`;

  try {
    // Get cached or fetch fresh species data
    const species = await getCachedOrFetch(
      cacheKey,
      () => getSpeciesInfo(taxonId),
      CACHE_TTL.SPECIES
    );

    return NextResponse.json(species);
  } catch (error) {
    console.error('Error fetching species:', error);
    return NextResponse.json(
      { error: 'Species not found' },
      { status: 404 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { searchSpecies } from '@/lib/sources/inaturalist';
import { getCachedOrFetch } from '@/lib/cache';
import { CACHE_TTL } from '@/lib/constants';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  // Validate query
  if (!query || query.length < 2) {
    return NextResponse.json({
      results: [],
      message: 'Query must be at least 2 characters',
    });
  }

  const cacheKey = `search:${query.toLowerCase()}`;

  try {
    // Get cached or fetch fresh search results
    const results = await getCachedOrFetch(
      cacheKey,
      () => searchSpecies(query),
      CACHE_TTL.SEARCH
    );

    return NextResponse.json({ results });
  } catch (error) {
    console.error('Error searching species:', error);
    return NextResponse.json(
      { error: 'Search failed' },
      { status: 500 }
    );
  }
}

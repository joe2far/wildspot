import { NextRequest, NextResponse } from 'next/server';
import { searchObservations } from '@/lib/sources/inaturalist';
import { getCachedOrFetch } from '@/lib/cache';
import { CACHE_TTL } from '@/lib/constants';
import { generateCacheKey, parseBoolean } from '@/lib/utils';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  // Parse query parameters
  const lat = parseFloat(searchParams.get('lat') || '0');
  const lng = parseFloat(searchParams.get('lng') || '0');
  const radius = parseFloat(searchParams.get('radius') || '10');
  const kingdom = searchParams.get('kingdom') || undefined;
  const taxonClass = searchParams.get('class') || undefined;
  const taxonId = searchParams.get('taxonId')
    ? parseInt(searchParams.get('taxonId')!)
    : undefined;
  const verifiedOnly = parseBoolean(searchParams.get('verified'));
  const recentOnly = parseBoolean(searchParams.get('recent'));
  const limit = parseInt(searchParams.get('limit') || '200');

  // Validate required parameters
  if (!lat || !lng) {
    return NextResponse.json(
      { error: 'lat and lng parameters are required' },
      { status: 400 }
    );
  }

  // Generate cache key
  const cacheKey = generateCacheKey('observations', {
    lat: lat.toFixed(2),
    lng: lng.toFixed(2),
    radius,
    kingdom,
    class: taxonClass,
    taxonId,
    verified: verifiedOnly,
    recent: recentOnly,
  });

  try {
    // Get cached or fetch fresh data
    const observations = await getCachedOrFetch(
      cacheKey,
      async () => {
        // Map params to iNaturalist format
        const iNatParams: any = {
          lat,
          lng,
          radius,
          per_page: Math.min(limit, 200),
          photos: true, // Always require photos for better UX
          quality_grade: verifiedOnly ? 'research' : undefined,
        };

        // Filter by specific species
        if (taxonId) {
          iNatParams.taxon_id = taxonId;
        }
        // Filter by taxon class
        else if (taxonClass) {
          iNatParams.iconic_taxa = taxonClass;
        }
        // Filter by kingdom
        else if (kingdom && kingdom !== 'all') {
          if (kingdom === 'Plantae') {
            iNatParams.iconic_taxa = 'Plantae';
          } else if (kingdom === 'Fungi') {
            iNatParams.iconic_taxa = 'Fungi';
          }
          // For Animalia, we don't filter (it's the default)
        }

        // Filter by date (recent = last 30 days)
        if (recentOnly) {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          iNatParams.d1 = thirtyDaysAgo.toISOString().split('T')[0];
        }

        // Fetch observations
        return await searchObservations(iNatParams);
      },
      recentOnly ? CACHE_TTL.OBSERVATIONS_RECENT : CACHE_TTL.OBSERVATIONS
    );

    return NextResponse.json({
      observations,
      total: observations.length,
      params: {
        lat,
        lng,
        radius,
        kingdom,
        taxonClass,
        taxonId,
        verifiedOnly,
        recentOnly,
      },
    });
  } catch (error) {
    console.error('Error fetching observations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch observations' },
      { status: 500 }
    );
  }
}

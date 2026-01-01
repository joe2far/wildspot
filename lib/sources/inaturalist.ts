import {
  Observation,
  Species,
  iNatSearchParams,
  iNatObservation,
  iNatTaxon,
  IconType,
} from '@/types';
import { INATURALIST_API, ICON_MAP } from '@/lib/constants';

/**
 * Search for observations from iNaturalist
 */
export async function searchObservations(
  params: iNatSearchParams
): Promise<Observation[]> {
  const queryParams = new URLSearchParams({
    lat: params.lat.toString(),
    lng: params.lng.toString(),
    radius: params.radius.toString(),
    photos: params.photos !== false ? 'true' : 'false',
    per_page: (params.per_page || 100).toString(),
    page: (params.page || 1).toString(),
  });

  // Add optional parameters
  if (params.quality_grade) {
    queryParams.append('quality_grade', params.quality_grade);
  }
  if (params.taxon_id) {
    queryParams.append('taxon_id', params.taxon_id.toString());
  }
  if (params.iconic_taxa) {
    queryParams.append('iconic_taxa', params.iconic_taxa);
  }
  if (params.order_by) {
    queryParams.append('order_by', params.order_by);
  }
  if (params.d1) {
    queryParams.append('d1', params.d1);
  }
  if (params.d2) {
    queryParams.append('d2', params.d2);
  }

  const url = `${INATURALIST_API}/observations?${queryParams}`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'WildSpot/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`iNaturalist API error: ${response.status}`);
    }

    const data = await response.json();
    return data.results.map(transformiNatObservation);
  } catch (error) {
    console.error('Error fetching observations:', error);
    throw error;
  }
}

/**
 * Transform iNaturalist observation to our format
 */
function transformiNatObservation(raw: iNatObservation): Observation {
  const photo = raw.photos?.[0];
  const taxon = raw.taxon;

  // Determine kingdom
  let kingdom: 'Animalia' | 'Plantae' | 'Fungi' = 'Animalia';
  if (taxon?.iconic_taxon_name === 'Plantae') {
    kingdom = 'Plantae';
  } else if (taxon?.iconic_taxon_name === 'Fungi') {
    kingdom = 'Fungi';
  }

  // Parse location
  let latitude = 0;
  let longitude = 0;
  if (raw.geojson?.coordinates) {
    [longitude, latitude] = raw.geojson.coordinates;
  } else if (raw.location) {
    const parts = raw.location.split(',');
    latitude = parseFloat(parts[0]) || 0;
    longitude = parseFloat(parts[1]) || 0;
  }

  return {
    id: `inat_${raw.id}`,
    externalId: raw.id.toString(),
    source: 'inaturalist',

    taxonId: taxon?.id || 0,
    scientificName: taxon?.name || 'Unknown',
    commonName: taxon?.preferred_common_name || taxon?.name || 'Unknown',
    kingdom,
    taxonClass: taxon?.iconic_taxon_name || null,
    taxonOrder: null,
    taxonFamily: null,

    latitude,
    longitude,
    accuracy: raw.positional_accuracy,
    placeName: raw.place_guess,
    country: raw.place_guess?.split(',').pop()?.trim() || null,

    photoUrl: photo?.url?.replace('square', 'medium') || null,
    photoThumbnail: photo?.url || null,
    photoAttribution: photo?.attribution || `© ${raw.user?.login}`,
    photoLicense: photo?.license_code || 'all-rights-reserved',

    observedAt: new Date(raw.observed_on || raw.created_at),
    observer: raw.user?.login || 'Unknown',
    sourceUrl: raw.uri || `https://www.inaturalist.org/observations/${raw.id}`,
    qualityGrade: raw.quality_grade,

    isVerified: raw.quality_grade === 'research',
    iconType: mapIconicTaxonToIcon(taxon?.iconic_taxon_name),
  };
}

/**
 * Map iNaturalist iconic taxon to our icon type
 */
function mapIconicTaxonToIcon(iconicTaxon?: string): IconType {
  if (!iconicTaxon) return 'other';

  const mapping: Record<string, IconType> = {
    Mammalia: 'mammal',
    Aves: 'bird',
    Reptilia: 'reptile',
    Amphibia: 'amphibian',
    Actinopterygii: 'fish',
    Insecta: 'insect',
    Arachnida: 'insect',
    Mollusca: 'other',
    Plantae: 'plant',
    Fungi: 'fungi',
  };

  return mapping[iconicTaxon] || 'other';
}

/**
 * Get species information from iNaturalist
 */
export async function getSpeciesInfo(taxonId: number): Promise<Species> {
  const url = `${INATURALIST_API}/taxa/${taxonId}`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'WildSpot/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`iNaturalist API error: ${response.status}`);
    }

    const data = await response.json();
    const taxon: iNatTaxon = data.results[0];

    if (!taxon) {
      throw new Error(`Species ${taxonId} not found`);
    }

    return transformiNatTaxon(taxon);
  } catch (error) {
    console.error('Error fetching species info:', error);
    throw error;
  }
}

/**
 * Transform iNaturalist taxon to our Species format
 */
function transformiNatTaxon(taxon: iNatTaxon): Species {
  // Build common names object
  const commonNames: Record<string, string> = {};
  if (taxon.names) {
    taxon.names.forEach((name) => {
      commonNames[name.locale] = name.name;
    });
  }

  return {
    taxonId: taxon.id,
    scientificName: taxon.name,
    commonName: taxon.preferred_common_name || taxon.name,
    commonNames,

    kingdom: taxon.iconic_taxon_name || 'Unknown',
    phylum: null,
    class: taxon.iconic_taxon_name || null,
    order: null,
    family: null,
    genus: null,

    description: taxon.wikipedia_summary || null,
    wikipediaUrl: taxon.wikipedia_url || null,
    thumbnailUrl: taxon.default_photo?.medium_url || null,

    conservationStatus: taxon.conservation_status?.status || null,
    isEndangered: ['EN', 'CR', 'VU'].includes(
      taxon.conservation_status?.status || ''
    ),
    isInvasive: taxon.introduced || false,

    totalObservations: taxon.observations_count || 0,
    observersCount: taxon.observations_count || 0, // Approximate
  };
}

/**
 * Search for species by name (autocomplete)
 */
export async function searchSpecies(query: string): Promise<any[]> {
  const url = `${INATURALIST_API}/taxa/autocomplete?q=${encodeURIComponent(
    query
  )}&per_page=10`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'WildSpot/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`iNaturalist API error: ${response.status}`);
    }

    const data = await response.json();

    return data.results.map((taxon: iNatTaxon) => ({
      taxonId: taxon.id,
      scientificName: taxon.name,
      commonName: taxon.preferred_common_name || taxon.name,
      thumbnailUrl: taxon.default_photo?.square_url || null,
      observationCount: taxon.observations_count || 0,
      rank: taxon.rank,
    }));
  } catch (error) {
    console.error('Error searching species:', error);
    return [];
  }
}

/**
 * Get icon emoji for a taxon class
 */
export function getIconForTaxon(taxonClass: string | null): string {
  if (!taxonClass) return ICON_MAP.default;
  return ICON_MAP[taxonClass] || ICON_MAP.default;
}

import {
  IconType,
  Observation,
  ObservationQuery,
  ObservationsResponse,
  PhotoInfo,
  SearchResult,
  Species,
  iNatListResponse,
  iNatObservation,
  iNatPhoto,
  iNatTaxon,
} from '@/types';
import { CACHE_TTL, ICON_MAP, ICONIC_TAXA } from '@/lib/constants';
import { ALLOWED_LICENSES, LICENSES, LicenseCode, allowedLicense } from '@/lib/licenses';
import { inatPhotoSize, safeHttpUrl } from '@/lib/safe-url';
import { InatClient, getInatClient } from '@/lib/inat/client';

const INAT_WEB = 'https://www.inaturalist.org';

/* ------------------------------------------------------------------ */
/* Queries                                                              */
/* ------------------------------------------------------------------ */

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Validate and normalise an observation query. Coordinates are rounded to two
 * decimals (~1 km) to improve cache hits and avoid sending/storing precise
 * user locations.
 */
export function normalizeObservationQuery(q: ObservationQuery): ObservationQuery | null {
  if (!Number.isFinite(q.lat) || !Number.isFinite(q.lng)) return null;
  if (Math.abs(q.lat) > 90 || Math.abs(q.lng) > 180) return null;
  const round = (n: number) => Math.round(n * 100) / 100;
  const iconicTaxa =
    q.iconicTaxa && (ICONIC_TAXA as readonly string[]).includes(q.iconicTaxa) ? q.iconicTaxa : undefined;
  const taxonId = q.taxonId && Number.isInteger(q.taxonId) && q.taxonId > 0 ? q.taxonId : undefined;
  return {
    lat: round(q.lat),
    lng: round(q.lng),
    radius: clamp(Number.isFinite(q.radius) ? q.radius : 10, 1, 50),
    iconicTaxa: taxonId ? undefined : iconicTaxa,
    taxonId,
    verifiedOnly: Boolean(q.verifiedOnly),
    recentOnly: Boolean(q.recentOnly),
    limit: clamp(q.limit ?? 200, 1, 200),
  };
}

/** Map a normalised query to iNaturalist /observations parameters. */
export function toInatObservationParams(
  q: ObservationQuery,
  licenses: readonly LicenseCode[] = ALLOWED_LICENSES,
  today: Date = new Date()
) {
  let d1: string | undefined;
  if (q.recentOnly) {
    const since = new Date(today);
    since.setUTCDate(since.getUTCDate() - 30);
    d1 = since.toISOString().slice(0, 10);
  }
  return {
    lat: q.lat,
    lng: q.lng,
    radius: q.radius,
    per_page: q.limit ?? 200,
    photos: true,
    // Ask the API to pre-filter to openly licensed content; we filter locally too.
    license: licenses.join(','),
    photo_license: licenses.join(','),
    quality_grade: q.verifiedOnly ? 'research' : undefined,
    taxon_id: q.taxonId,
    iconic_taxa: q.taxonId ? undefined : q.iconicTaxa,
    d1,
  };
}

/* ------------------------------------------------------------------ */
/* Transforms (licence filtering happens here)                          */
/* ------------------------------------------------------------------ */

/** Keep a photo only if its licence is open/allowed and its URL is safe. */
export function toPhotoInfo(
  raw: (iNatPhoto & { square_url?: string | null; medium_url?: string | null }) | null | undefined,
  allowed: readonly LicenseCode[] = ALLOWED_LICENSES
): PhotoInfo | null {
  if (!raw) return null;
  const license = allowedLicense(raw.license_code, allowed);
  if (!license) return null;
  const base = raw.url ?? raw.square_url ?? raw.medium_url;
  const url = safeHttpUrl(raw.medium_url) ?? inatPhotoSize(base, 'medium');
  // iNaturalist's "square" size is a centre crop; use the uncropped "small"
  // size for no-derivatives (ND) photos.
  const thumbnailUrl = LICENSES[license].derivatives
    ? safeHttpUrl(raw.square_url) ?? inatPhotoSize(base, 'square')
    : inatPhotoSize(base, 'small');
  if (!url || !thumbnailUrl) return null;
  const attribution =
    typeof raw.attribution === 'string' && raw.attribution.trim() !== ''
      ? raw.attribution.trim()
      : null;
  if (!attribution) return null; // never show a photo without its credit
  return { id: raw.id, url, thumbnailUrl, attribution, license };
}

function mapIconicTaxonToIcon(iconicTaxon?: string | null): IconType {
  const mapping: Record<string, IconType> = {
    Mammalia: 'mammal',
    Aves: 'bird',
    Reptilia: 'reptile',
    Amphibia: 'amphibian',
    Actinopterygii: 'fish',
    Insecta: 'insect',
    Arachnida: 'insect',
    Plantae: 'plant',
    Fungi: 'fungi',
  };
  return (iconicTaxon && mapping[iconicTaxon]) || 'other';
}

/**
 * Transform an iNaturalist observation. Returns null when the observation
 * must not be shown: licence null/unknown (all rights reserved) or not in the
 * allowed set, or no public coordinates.
 */
export function transformObservation(
  raw: iNatObservation,
  allowed: readonly LicenseCode[] = ALLOWED_LICENSES
): Observation | null {
  const observationLicense = allowedLicense(raw.license_code, allowed);
  if (!observationLicense) return null;

  // Only the public (possibly obscured) coordinates are used.
  const coords = raw.geojson?.coordinates;
  if (!coords || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) return null;
  const [longitude, latitude] = coords;

  const taxon = raw.taxon;
  const iconic = taxon?.iconic_taxon_name ?? null;
  const kingdom: Observation['kingdom'] =
    iconic === 'Plantae' ? 'Plantae' : iconic === 'Fungi' ? 'Fungi' : 'Animalia';

  const login = raw.user?.login || 'unknown';
  const obscured =
    Boolean(raw.obscured) ||
    raw.geoprivacy === 'obscured' ||
    raw.taxon_geoprivacy === 'obscured' ||
    raw.taxon_geoprivacy === 'private';

  return {
    id: `inat_${raw.id}`,
    externalId: String(raw.id),
    source: 'inaturalist',

    taxonId: taxon?.id ?? 0,
    scientificName: taxon?.name || 'Unknown',
    commonName: taxon?.preferred_common_name || taxon?.name || 'Unknown',
    kingdom,
    taxonClass: iconic,

    latitude,
    longitude,
    accuracy: raw.public_positional_accuracy ?? null,
    placeName: raw.place_guess || null,
    obscured,

    photos: (raw.photos ?? [])
      .map((photo) => toPhotoInfo(photo, allowed))
      .filter((photo): photo is PhotoInfo => photo !== null),

    observedOn: raw.observed_on || raw.time_observed_at || null,
    observer: {
      login,
      name: raw.user?.name?.trim() || null,
      profileUrl: `${INAT_WEB}/people/${encodeURIComponent(login)}`,
    },
    observationLicense,
    sourceUrl: `${INAT_WEB}/observations/${encodeURIComponent(String(raw.id))}`,
    qualityGrade: raw.quality_grade,

    isVerified: raw.quality_grade === 'research',
    iconType: mapIconicTaxonToIcon(iconic),
  };
}

export function transformObservations(
  results: iNatObservation[],
  allowed: readonly LicenseCode[] = ALLOWED_LICENSES
): ObservationsResponse {
  const observations = results
    .map((raw) => transformObservation(raw, allowed))
    .filter((obs): obs is Observation => obs !== null);
  return { observations, total: observations.length, excluded: results.length - observations.length };
}

export function transformSearchResult(
  taxon: iNatTaxon,
  allowed: readonly LicenseCode[] = ALLOWED_LICENSES
): SearchResult {
  return {
    taxonId: taxon.id,
    scientificName: taxon.name,
    commonName: taxon.preferred_common_name || taxon.name,
    photo: toPhotoInfo(taxon.default_photo, allowed),
    observationCount: taxon.observations_count ?? 0,
    rank: taxon.rank ?? null,
  };
}

function transformTaxon(taxon: iNatTaxon): Species {
  const status = taxon.conservation_status?.status?.toUpperCase() ?? null;
  return {
    taxonId: taxon.id,
    scientificName: taxon.name,
    commonName: taxon.preferred_common_name || taxon.name,
    rank: taxon.rank ?? null,
    iconicTaxon: taxon.iconic_taxon_name ?? null,
    wikipediaUrl: safeHttpUrl(taxon.wikipedia_url),
    photo: toPhotoInfo(taxon.default_photo),
    conservationStatus: status,
    isEndangered: ['EN', 'CR', 'VU'].includes(status ?? ''),
    isIntroduced: Boolean(taxon.introduced),
    totalObservations: taxon.observations_count ?? 0,
  };
}

/* ------------------------------------------------------------------ */
/* Fetchers (used directly in the browser, or by the /api proxy)        */
/* ------------------------------------------------------------------ */

export async function fetchObservations(
  query: ObservationQuery,
  client: InatClient = getInatClient()
): Promise<ObservationsResponse> {
  const q = normalizeObservationQuery(query);
  if (!q) throw new Error('Invalid location');
  const ttl = q.recentOnly ? CACHE_TTL.OBSERVATIONS_RECENT : CACHE_TTL.OBSERVATIONS;
  const data = await client.getJson<iNatListResponse<iNatObservation>>(
    '/observations',
    toInatObservationParams(q),
    ttl
  );
  return transformObservations(data.results ?? []);
}

/** Returns null if the observation does not exist or is not openly licensed. */
export async function fetchObservation(
  id: number,
  client: InatClient = getInatClient()
): Promise<Observation | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const data = await client.getJson<iNatListResponse<iNatObservation>>(
    `/observations/${id}`,
    {},
    CACHE_TTL.OBSERVATIONS
  );
  const raw = data.results?.[0];
  return raw ? transformObservation(raw) : null;
}

export async function searchTaxa(
  query: string,
  client: InatClient = getInatClient()
): Promise<SearchResult[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const data = await client.getJson<iNatListResponse<iNatTaxon>>(
    '/taxa/autocomplete',
    { q, per_page: 10 },
    CACHE_TTL.SEARCH
  );
  return (data.results ?? []).map((taxon) => transformSearchResult(taxon));
}

export async function fetchSpecies(
  taxonId: number,
  client: InatClient = getInatClient()
): Promise<Species | null> {
  if (!Number.isInteger(taxonId) || taxonId <= 0) return null;
  const data = await client.getJson<iNatListResponse<iNatTaxon>>(
    `/taxa/${taxonId}`,
    {},
    CACHE_TTL.SPECIES
  );
  const taxon = data.results?.[0];
  return taxon ? transformTaxon(taxon) : null;
}

/**
 * Get icon emoji for a taxon class
 */
export function getIconForTaxon(taxonClass: string | null): string {
  if (!taxonClass) return ICON_MAP.default;
  return ICON_MAP[taxonClass] || ICON_MAP.default;
}

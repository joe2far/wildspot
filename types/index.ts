import type { LicenseCode } from '@/lib/licenses';

/** An openly licensed photo, ready to display with its credit. */
export interface PhotoInfo {
  id: number;
  /** Medium-size image URL (validated http/https). */
  url: string;
  /** Square thumbnail URL (validated http/https). */
  thumbnailUrl: string;
  /** iNaturalist's original attribution string, e.g. "(c) Jane Doe, some rights reserved (CC BY-NC)". */
  attribution: string;
  license: LicenseCode;
}

export interface ObserverInfo {
  login: string;
  /** Display name if the observer has set one, else null. */
  name: string | null;
  profileUrl: string;
}

// Core wildlife observation data structure (only openly licensed observations)
export interface Observation {
  id: string;
  externalId: string;
  source: 'inaturalist';

  // Species
  taxonId: number;
  scientificName: string;
  commonName: string;
  kingdom: 'Animalia' | 'Plantae' | 'Fungi';
  taxonClass: string | null;

  // Location (public coordinates only; obscured observations stay obscured)
  latitude: number;
  longitude: number;
  /** Public positional accuracy in metres, if known. */
  accuracy: number | null;
  placeName: string | null;
  /** True when iNaturalist has obscured the coordinates (geoprivacy or sensitive taxon). */
  obscured: boolean;

  // Media: only openly licensed photos are kept
  photos: PhotoInfo[];

  // Metadata
  /** "YYYY-MM-DD" (observed date) or ISO timestamp fallback; null if unknown. */
  observedOn: string | null;
  observer: ObserverInfo;
  observationLicense: LicenseCode;
  sourceUrl: string;
  qualityGrade: 'research' | 'needs_id' | 'casual';

  // Computed
  isVerified: boolean;
  iconType: IconType;
}

export type IconType =
  | 'mammal'
  | 'bird'
  | 'reptile'
  | 'amphibian'
  | 'fish'
  | 'insect'
  | 'plant'
  | 'tree'
  | 'flower'
  | 'fungi'
  | 'other';

// Species information
export interface Species {
  taxonId: number;
  scientificName: string;
  commonName: string;
  rank: string | null;
  iconicTaxon: string | null;
  wikipediaUrl: string | null;
  photo: PhotoInfo | null;
  conservationStatus: string | null;
  isEndangered: boolean;
  isIntroduced: boolean;
  totalObservations: number;
}

/** App-level observation query (shared by direct and proxy modes). */
export interface ObservationQuery {
  lat: number;
  lng: number;
  /** km */
  radius: number;
  /** iNaturalist iconic taxon name, e.g. "Aves" or "Plantae". */
  iconicTaxa?: string;
  taxonId?: number;
  verifiedOnly?: boolean;
  recentOnly?: boolean;
  limit?: number;
}

// iNaturalist API types (only the fields WildSpot reads)
export interface iNatPhoto {
  id: number;
  url?: string | null;
  attribution?: string | null;
  license_code?: string | null;
}

export interface iNatObservation {
  id: number;
  uri?: string;
  quality_grade: 'research' | 'needs_id' | 'casual';
  observed_on?: string | null;
  time_observed_at?: string | null;
  created_at?: string | null;
  place_guess?: string | null;
  location?: string | null;
  obscured?: boolean;
  geoprivacy?: string | null;
  taxon_geoprivacy?: string | null;
  public_positional_accuracy?: number | null;
  positional_accuracy?: number | null;
  license_code?: string | null;
  geojson?: {
    type: string;
    coordinates: [number, number];
  } | null;
  taxon?: {
    id: number;
    name: string;
    preferred_common_name?: string | null;
    iconic_taxon_name?: string | null;
    rank?: string;
  } | null;
  photos?: iNatPhoto[] | null;
  user?: {
    id: number;
    login: string;
    name?: string | null;
  } | null;
}

export interface iNatTaxon {
  id: number;
  name: string;
  preferred_common_name?: string | null;
  iconic_taxon_name?: string | null;
  rank?: string | null;
  observations_count?: number;
  default_photo?: (iNatPhoto & {
    square_url?: string | null;
    medium_url?: string | null;
  }) | null;
  wikipedia_url?: string | null;
  conservation_status?: { status?: string | null } | null;
  introduced?: boolean;
}

export interface iNatListResponse<T> {
  total_results: number;
  page: number;
  per_page: number;
  results: T[];
}

// Filter categories
export interface CategoryFilter {
  label: string;
  icon: string;
  filter: { kingdom?: 'Animalia' | 'Plantae' | 'Fungi'; taxonClass?: string };
  color: string;
}

// API Response types
export interface ObservationsResponse {
  observations: Observation[];
  /** Number of openly licensed observations returned. */
  total: number;
  /** Observations dropped locally because their licence was not open. */
  excluded: number;
}

export interface SearchResult {
  taxonId: number;
  scientificName: string;
  commonName: string;
  /** Openly licensed taxon photo (iNaturalist default_photo), or null. */
  photo: PhotoInfo | null;
  observationCount: number;
  rank: string | null;
}

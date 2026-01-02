// Core wildlife observation data structure
export interface Observation {
  id: string;
  externalId: string;
  source: 'inaturalist' | 'gbif' | 'flickr' | 'ebird';

  // Species
  taxonId: number;
  scientificName: string;
  commonName: string;
  kingdom: 'Animalia' | 'Plantae' | 'Fungi';
  taxonClass: string | null;
  taxonOrder: string | null;
  taxonFamily: string | null;

  // Location
  latitude: number;
  longitude: number;
  accuracy: number | null;
  placeName: string | null;
  country: string | null;

  // Media
  photoUrl: string | null;
  photoThumbnail: string | null;
  photoAttribution: string;
  photoLicense: string;

  // Metadata
  observedAt: Date;
  observer: string;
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
  commonNames: Record<string, string>;

  kingdom: string;
  phylum: string | null;
  class: string | null;
  order: string | null;
  family: string | null;
  genus: string | null;

  description: string | null;
  wikipediaUrl: string | null;
  thumbnailUrl: string | null;

  conservationStatus: string | null;
  isEndangered: boolean;
  isInvasive: boolean;

  totalObservations: number;
  observersCount: number;
}

// Search and filter parameters
export interface SearchParams {
  // Location
  latitude: number;
  longitude: number;
  radius: number; // km

  // Filters
  kingdom?: 'Animalia' | 'Plantae' | 'Fungi' | 'all';
  taxonClass?: string;
  taxonId?: number;
  searchQuery?: string;

  // Time
  observedAfter?: Date;
  observedBefore?: Date;
  recentOnly?: boolean;

  // Quality
  verifiedOnly?: boolean;
  withPhotos?: boolean;

  // Pagination
  limit?: number;
  offset?: number;
}

// iNaturalist API types
export interface iNatSearchParams {
  lat: number;
  lng: number;
  radius: number;
  taxon_id?: number;
  iconic_taxa?: string;
  quality_grade?: 'research' | 'needs_id' | 'casual';
  photos?: boolean;
  per_page?: number;
  page?: number;
  order_by?: 'observed_on' | 'created_at' | 'votes';
  d1?: string;
  d2?: string;
}

export interface iNatObservation {
  id: number;
  uri: string;
  quality_grade: 'research' | 'needs_id' | 'casual';
  observed_on: string;
  created_at: string;
  place_guess: string;
  location: string;
  positional_accuracy: number | null;
  geojson: {
    type: string;
    coordinates: [number, number];
  };
  taxon: {
    id: number;
    name: string;
    preferred_common_name: string;
    iconic_taxon_name: string;
    ancestor_ids: number[];
    rank: string;
  };
  photos: Array<{
    id: number;
    url: string;
    attribution: string;
    license_code: string;
  }>;
  user: {
    id: number;
    login: string;
  };
}

export interface iNatTaxon {
  id: number;
  name: string;
  preferred_common_name: string;
  iconic_taxon_name: string;
  rank: string;
  ancestor_ids: number[];
  observations_count: number;
  default_photo: {
    square_url: string;
    medium_url: string;
  } | null;
  wikipedia_url: string | null;
  wikipedia_summary: string | null;
  conservation_status: {
    status: string;
  } | null;
  introduced: boolean;
  names: Array<{
    locale: string;
    name: string;
  }>;
}

// Filter categories
export interface CategoryFilter {
  label: string;
  icon: string;
  filter: Partial<SearchParams>;
  color: string;
}

// Map bounds
export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

// API Response types
export interface ObservationsResponse {
  observations: Observation[];
  total: number;
  cached: boolean;
}

export interface SearchResult {
  taxonId: number;
  scientificName: string;
  commonName: string;
  thumbnailUrl: string | null;
  observationCount: number;
  rank: string;
}

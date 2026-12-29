import { CategoryFilter } from '@/types';

// Popular species with taxon IDs for quick filters
export const POPULAR_SPECIES = {
  // Mammals
  fox: { taxonId: 42069, name: 'Red Fox', class: 'Mammalia' },
  hedgehog: { taxonId: 42391, name: 'European Hedgehog', class: 'Mammalia' },
  badger: { taxonId: 41976, name: 'European Badger', class: 'Mammalia' },
  deer: { taxonId: 42240, name: 'Deer', class: 'Mammalia' },
  squirrel: { taxonId: 46017, name: 'Red Squirrel', class: 'Mammalia' },
  rabbit: { taxonId: 43151, name: 'European Rabbit', class: 'Mammalia' },
  otter: { taxonId: 41840, name: 'Eurasian Otter', class: 'Mammalia' },
  bat: { taxonId: 40268, name: 'Bats', class: 'Mammalia' },

  // Birds
  robin: { taxonId: 12727, name: 'European Robin', class: 'Aves' },
  magpie: { taxonId: 8010, name: 'Eurasian Magpie', class: 'Aves' },
  owl: { taxonId: 19350, name: 'Owls', class: 'Aves' },
  kingfisher: { taxonId: 2997, name: 'Common Kingfisher', class: 'Aves' },
  heron: { taxonId: 4956, name: 'Grey Heron', class: 'Aves' },
  swan: { taxonId: 6890, name: 'Mute Swan', class: 'Aves' },

  // Plants & Trees
  oak: { taxonId: 47602, name: 'Oaks', class: 'Magnoliopsida' },
  bluebell: { taxonId: 55860, name: 'Bluebell', class: 'Liliopsida' },
  foxglove: { taxonId: 50310, name: 'Foxglove', class: 'Magnoliopsida' },
  primrose: { taxonId: 56050, name: 'Primrose', class: 'Magnoliopsida' },

  // Fungi
  flyAgaric: { taxonId: 48715, name: 'Fly Agaric', class: 'Agaricomycetes' },
} as const;

// Category mappings for filter UI
export const CATEGORIES: Record<string, CategoryFilter> = {
  all: {
    label: 'All',
    icon: '🌍',
    filter: {},
    color: '#6b7280',
  },
  mammals: {
    label: 'Mammals',
    icon: '🦊',
    filter: { kingdom: 'Animalia', taxonClass: 'Mammalia' },
    color: '#f97316',
  },
  birds: {
    label: 'Birds',
    icon: '🦅',
    filter: { kingdom: 'Animalia', taxonClass: 'Aves' },
    color: '#0ea5e9',
  },
  reptiles: {
    label: 'Reptiles',
    icon: '🦎',
    filter: { kingdom: 'Animalia', taxonClass: 'Reptilia' },
    color: '#84cc16',
  },
  amphibians: {
    label: 'Amphibians',
    icon: '🐸',
    filter: { kingdom: 'Animalia', taxonClass: 'Amphibia' },
    color: '#14b8a6',
  },
  insects: {
    label: 'Insects',
    icon: '🦋',
    filter: { kingdom: 'Animalia', taxonClass: 'Insecta' },
    color: '#f59e0b',
  },
  fish: {
    label: 'Fish',
    icon: '🐟',
    filter: { kingdom: 'Animalia', taxonClass: 'Actinopterygii' },
    color: '#06b6d4',
  },
  plants: {
    label: 'Plants',
    icon: '🌿',
    filter: { kingdom: 'Plantae' },
    color: '#22c55e',
  },
  fungi: {
    label: 'Fungi',
    icon: '🍄',
    filter: { kingdom: 'Fungi' },
    color: '#a855f7',
  },
};

// Icon mapping based on taxon class
export const ICON_MAP: Record<string, string> = {
  // Animals
  Mammalia: '🦊',
  Aves: '🦅',
  Reptilia: '🦎',
  Amphibia: '🐸',
  Actinopterygii: '🐟',
  Insecta: '🦋',
  Arachnida: '🕷️',
  Mollusca: '🐌',

  // Plants
  Plantae: '🌿',
  Magnoliopsida: '🌸',
  Liliopsida: '🌾',

  // Fungi
  Fungi: '🍄',
  Agaricomycetes: '🍄',

  // Default
  default: '📍',
};

// Color mapping by taxon class
export const COLOR_MAP: Record<string, string> = {
  Mammalia: '#f97316',
  Aves: '#0ea5e9',
  Reptilia: '#84cc16',
  Amphibia: '#14b8a6',
  Actinopterygii: '#06b6d4',
  Insecta: '#f59e0b',
  Arachnida: '#f59e0b',
  Plantae: '#22c55e',
  Magnoliopsida: '#ec4899',
  Liliopsida: '#a855f7',
  Fungi: '#a855f7',
  default: '#6b7280',
};

// Default map center (Dublin, Ireland)
export const DEFAULT_MAP_CENTER: [number, number] = [53.3498, -6.2603];
export const DEFAULT_MAP_ZOOM = 12;

// iNaturalist iconic taxa accepted by the observation filters
export const ICONIC_TAXA = [
  'Mammalia',
  'Aves',
  'Reptilia',
  'Amphibia',
  'Actinopterygii',
  'Insecta',
  'Arachnida',
  'Mollusca',
  'Plantae',
  'Fungi',
] as const;

// Delay before a map pan/zoom triggers a new observation query (ms)
export const MAP_MOVE_DEBOUNCE_MS = 600;

// Cache TTLs (in seconds)
export const CACHE_TTL = {
  OBSERVATIONS: 3600, // 1 hour
  OBSERVATIONS_RECENT: 1800, // 30 minutes
  SPECIES: 604800, // 7 days
  SEARCH: 3600, // 1 hour
  /** Browser/CDN cache for proxy responses (seconds) */
  HTTP_MAX_AGE: 300,
} as const;

// Marker cluster configuration
export const CLUSTER_CONFIG = {
  maxClusterRadius: 80,
  spiderfyOnMaxZoom: true,
  showCoverageOnHover: false,
  zoomToBoundsOnClick: true,
};

// Search radius options (km)
export const RADIUS_OPTIONS = [1, 5, 10, 25, 50, 100];

// Default search radius (km)
export const DEFAULT_RADIUS = 10;

// Quality grade options
export const QUALITY_GRADES = {
  research: { label: 'Research Grade', description: 'Verified by community' },
  needs_id: { label: 'Needs ID', description: 'Awaiting identification' },
  casual: { label: 'Casual', description: 'Not verifiable' },
} as const;

// Conservation status colors
export const CONSERVATION_STATUS_COLORS: Record<string, string> = {
  EX: '#000000', // Extinct
  EW: '#542344', // Extinct in Wild
  CR: '#d81e05', // Critically Endangered
  EN: '#fc7f3f', // Endangered
  VU: '#f9e814', // Vulnerable
  NT: '#cce226', // Near Threatened
  LC: '#60c659', // Least Concern
  DD: '#d3d3d3', // Data Deficient
  NE: '#ffffff', // Not Evaluated
};

// Conservation status labels
export const CONSERVATION_STATUS_LABELS: Record<string, string> = {
  EX: 'Extinct',
  EW: 'Extinct in Wild',
  CR: 'Critically Endangered',
  EN: 'Endangered',
  VU: 'Vulnerable',
  NT: 'Near Threatened',
  LC: 'Least Concern',
  DD: 'Data Deficient',
  NE: 'Not Evaluated',
};

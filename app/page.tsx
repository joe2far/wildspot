'use client';

import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { Observation } from '@/types';
import type { MapView } from '@/components/map/Map';
import { useObservations } from '@/hooks/useObservations';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { BottomSheet } from '@/components/layout/BottomSheet';
import { ObservationList } from '@/components/observations/ObservationList';
import { CategoryFilter } from '@/components/filters/CategoryFilter';
import { SearchBar } from '@/components/search/SearchBar';
import { LocationButton } from '@/components/map/LocationButton';
import { SiteAttribution } from '@/components/attribution/Attribution';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  CATEGORIES,
  MAP_MOVE_DEBOUNCE_MS,
} from '@/lib/constants';

// Dynamically import Map component (client-side only)
const Map = dynamic(() => import('@/components/map/Map').then((mod) => mod.Map), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-gray-100" aria-label="Loading map" />,
});

export default function Home() {
  // `view` is only changed when the app wants to move the map; user panning
  // updates `mapCenter`, which is debounced before it triggers a query.
  const [view, setView] = useState<MapView>({ center: DEFAULT_MAP_CENTER, zoom: DEFAULT_MAP_ZOOM });
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_MAP_CENTER);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTaxonId, setSelectedTaxonId] = useState<number>(0);

  const queryCenter = useDebouncedValue(mapCenter, MAP_MOVE_DEBOUNCE_MS);
  const categoryFilter = CATEGORIES[selectedCategory]?.filter || {};
  const iconicTaxa =
    categoryFilter.taxonClass ??
    (categoryFilter.kingdom === 'Plantae' || categoryFilter.kingdom === 'Fungi'
      ? categoryFilter.kingdom
      : undefined);

  const { observations, total, isLoading, error, retry } = useObservations({
    lat: queryCenter[0],
    lng: queryCenter[1],
    radius: 10,
    iconicTaxa,
    taxonId: selectedTaxonId || undefined,
    verifiedOnly: true, // Only show research-grade observations
  });

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setSelectedTaxonId(0); // Clear specific species filter
  };

  const handleSpeciesSelect = (taxonId: number) => {
    setSelectedTaxonId(taxonId);
    if (taxonId > 0) setSelectedCategory('all');
  };

  const moveTo = useCallback((center: [number, number], zoom: number) => {
    setView({ center, zoom });
    setMapCenter(center);
  }, []);

  const handleObservationClick = (observation: Observation) => {
    // Obscured locations are only approximate; don't zoom in as if they were exact.
    moveTo([observation.latitude, observation.longitude], observation.obscured ? 12 : 15);
  };

  const handleMoveEnd = useCallback((center: [number, number]) => setMapCenter(center), []);

  const status = error
    ? 'Could not load observations'
    : isLoading
      ? 'Loading...'
      : `${total} observations found`;

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Map */}
      <div className="absolute inset-0">
        <Map
          view={view}
          observations={observations}
          onMoveEnd={handleMoveEnd}
        />
      </div>

      {/* Header: above the bottom sheet so attribution and search stay visible */}
      <header className="absolute top-0 left-0 right-0 z-[1100] p-4 pointer-events-none bg-gradient-to-b from-black/30 to-transparent">
        <div className="max-w-2xl mx-auto space-y-3 pointer-events-auto">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl sm:text-2xl font-bold text-white drop-shadow-lg whitespace-nowrap">🌿 WildSpot</h1>
            <SiteAttribution
              includeOsm
              className="rounded-full bg-white/95 px-3 py-1 text-[11px] sm:text-xs text-gray-800 shadow text-right"
            />
          </div>
          <SearchBar onSpeciesSelect={handleSpeciesSelect} />
        </div>
      </header>

      {/* Location Button */}
      <div className="absolute top-36 right-4 z-[1050]">
        <LocationButton onLocationFound={(lat, lng) => moveTo([lat, lng], 13)} />
      </div>

      {/* Bottom Sheet */}
      <BottomSheet>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                {selectedTaxonId
                  ? 'Filtered Results'
                  : selectedCategory === 'all'
                    ? 'Nearby Observations'
                    : `${CATEGORIES[selectedCategory]?.label} Nearby`}
              </h2>
              <p className="text-sm text-muted-foreground" data-testid="observation-status">
                {status}
              </p>
            </div>
          </div>

          <CategoryFilter selectedCategory={selectedCategory} onCategoryChange={handleCategoryChange} />

          <ObservationList
            observations={observations}
            onObservationClick={handleObservationClick}
            isLoading={isLoading}
            error={error}
            onRetry={retry}
          />

          <p className="text-[11px] text-muted-foreground">
            Only openly licensed (Creative Commons / CC0) observations and photos are shown.
            Each photo keeps its photographer&apos;s attribution and licence.
          </p>
        </div>
      </BottomSheet>
    </div>
  );
}

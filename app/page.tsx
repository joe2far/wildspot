'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Observation } from '@/types';
import { useObservations } from '@/hooks/useObservations';
import { BottomSheet } from '@/components/layout/BottomSheet';
import { ObservationList } from '@/components/observations/ObservationList';
import { CategoryFilter } from '@/components/filters/CategoryFilter';
import { SearchBar } from '@/components/search/SearchBar';
import { LocationButton } from '@/components/map/LocationButton';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, CATEGORIES } from '@/lib/constants';

// Dynamically import Map component (client-side only)
const Map = dynamic(
  () => import('@/components/map/Map').then((mod) => mod.Map),
  { ssr: false }
);

export default function Home() {
  const [mapCenter, setMapCenter] = useState<[number, number]>(DEFAULT_MAP_CENTER);
  const [mapZoom, setMapZoom] = useState(DEFAULT_MAP_ZOOM);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTaxonId, setSelectedTaxonId] = useState<number>(0);
  const [selectedObservation, setSelectedObservation] = useState<Observation | null>(null);

  // Get category filter
  const categoryFilter = CATEGORIES[selectedCategory]?.filter || {};

  // Fetch observations
  const { observations, total, isLoading } = useObservations({
    lat: mapCenter[0],
    lng: mapCenter[1],
    radius: 10,
    kingdom: categoryFilter.kingdom,
    taxonClass: categoryFilter.taxonClass,
    taxonId: selectedTaxonId || undefined,
    verified: true, // Only show research-grade observations
  });

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setSelectedTaxonId(0); // Clear specific species filter
  };

  const handleSpeciesSelect = (taxonId: number, name: string) => {
    setSelectedTaxonId(taxonId);
    if (taxonId > 0) {
      setSelectedCategory('all'); // Clear category filter when searching
    }
  };

  const handleLocationFound = (lat: number, lng: number) => {
    setMapCenter([lat, lng]);
    setMapZoom(13);
  };

  const handleObservationClick = (observation: Observation) => {
    setSelectedObservation(observation);
    // In a full implementation, navigate to detail page
    // For now, just center the map on the observation
    setMapCenter([observation.latitude, observation.longitude]);
    setMapZoom(15);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* Map */}
      <div className="absolute inset-0">
        <Map
          center={mapCenter}
          zoom={mapZoom}
          observations={observations}
          onObservationClick={handleObservationClick}
          onMoveEnd={(center, zoom) => {
            setMapCenter(center);
            setMapZoom(zoom);
          }}
        />
      </div>

      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 p-4 bg-gradient-to-b from-black/20 to-transparent">
        <div className="max-w-2xl mx-auto space-y-3">
          {/* Title */}
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-white drop-shadow-lg">
              🌿 WildSpot
            </h1>
          </div>

          {/* Search Bar */}
          <SearchBar onSpeciesSelect={handleSpeciesSelect} />
        </div>
      </div>

      {/* Location Button */}
      <div className="absolute top-32 right-4 z-10">
        <LocationButton onLocationFound={handleLocationFound} />
      </div>

      {/* Bottom Sheet */}
      <BottomSheet>
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                {selectedTaxonId
                  ? 'Filtered Results'
                  : selectedCategory === 'all'
                  ? 'Nearby Observations'
                  : `${CATEGORIES[selectedCategory]?.label} Nearby`}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isLoading ? 'Loading...' : `${total} observations found`}
              </p>
            </div>
          </div>

          {/* Category Filters */}
          <CategoryFilter
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
          />

          {/* Observation List */}
          <ObservationList
            observations={observations}
            onObservationClick={handleObservationClick}
            isLoading={isLoading}
          />
        </div>
      </BottomSheet>
    </div>
  );
}

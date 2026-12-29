'use client';

import { useEffect } from 'react';
import { Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGeolocation } from '@/hooks/useGeolocation';

interface LocationButtonProps {
  onLocationFound: (lat: number, lng: number) => void;
}

/**
 * Centres the map on the user's location. The position stays in the browser;
 * observation queries round it to ~1 km and it is never logged.
 */
export function LocationButton({ onLocationFound }: LocationButtonProps) {
  const { position, loading, error, requestLocation } = useGeolocation();

  // Fire once per new position (previously this ran on every render and kept
  // snapping the map back to the user's location).
  useEffect(() => {
    if (position) onLocationFound(position.latitude, position.longitude);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position]);

  // Each successful request yields a new position object, which re-centres via the effect.
  const handleClick = () => requestLocation();

  return (
    <Button
      variant="secondary"
      size="icon"
      className="shadow-lg"
      onClick={handleClick}
      disabled={loading}
      title={error ? `Location unavailable: ${error}` : 'Find my location'}
      aria-label="Find my location"
    >
      <Target className={loading ? 'animate-spin' : ''} size={20} />
    </Button>
  );
}

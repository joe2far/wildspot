'use client';

import { Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useGeolocation } from '@/hooks/useGeolocation';

interface LocationButtonProps {
  onLocationFound: (lat: number, lng: number) => void;
}

export function LocationButton({ onLocationFound }: LocationButtonProps) {
  const { position, loading, requestLocation } = useGeolocation();

  const handleClick = () => {
    if (position) {
      onLocationFound(position.latitude, position.longitude);
    } else {
      requestLocation();
    }
  };

  // Auto-trigger on position change
  if (position && !loading) {
    setTimeout(() => {
      onLocationFound(position.latitude, position.longitude);
    }, 0);
  }

  return (
    <Button
      variant="secondary"
      size="icon"
      className="shadow-lg"
      onClick={handleClick}
      disabled={loading}
      title="Find my location"
    >
      <Target className={loading ? 'animate-spin' : ''} size={20} />
    </Button>
  );
}

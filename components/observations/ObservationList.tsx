'use client';

import { Observation } from '@/types';
import { ObservationCard } from './ObservationCard';

interface ObservationListProps {
  observations: Observation[];
  onObservationClick?: (observation: Observation) => void;
  isLoading?: boolean;
}

export function ObservationList({
  observations,
  onObservationClick,
  isLoading,
}: ObservationListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-24 bg-gray-200 rounded-xl animate-pulse-slow"
          />
        ))}
      </div>
    );
  }

  if (observations.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">🔍</div>
        <h3 className="font-semibold text-lg">No observations found</h3>
        <p className="text-sm text-muted-foreground mt-2">
          Try adjusting your filters or moving the map to a different area
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {observations.map((observation) => (
        <ObservationCard
          key={observation.id}
          observation={observation}
          onClick={() => onObservationClick?.(observation)}
        />
      ))}
    </div>
  );
}

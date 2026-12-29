'use client';

import { Observation } from '@/types';
import { ObservationCard } from './ObservationCard';

interface ObservationListProps {
  observations: Observation[];
  onObservationClick?: (observation: Observation) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function ObservationList({
  observations,
  onObservationClick,
  isLoading,
  error,
  onRetry,
}: ObservationListProps) {
  if (error) {
    return (
      <div className="text-center py-8 px-4 rounded-xl bg-red-50 border border-red-200" role="alert" data-testid="observations-error">
        <h3 className="font-semibold text-red-800">Couldn&apos;t load observations</h3>
        <p className="text-sm text-red-700 mt-1">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 px-3 py-1.5 rounded-md bg-red-700 text-white text-sm"
          >
            Try again
          </button>
        )}
      </div>
    );
  }

  if (isLoading && observations.length === 0) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-24 bg-gray-200 rounded-xl animate-pulse-slow" />
        ))}
      </div>
    );
  }

  if (observations.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-4">🔍</div>
        <h3 className="font-semibold text-lg">No openly licensed observations found</h3>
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

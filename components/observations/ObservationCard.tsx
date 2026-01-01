'use client';

import Image from 'next/image';
import { Observation } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatRelativeDate } from '@/lib/utils';
import { getIconForTaxon } from '@/lib/sources/inaturalist';
import { COLOR_MAP } from '@/lib/constants';

interface ObservationCardProps {
  observation: Observation;
  onClick?: () => void;
}

export function ObservationCard({ observation, onClick }: ObservationCardProps) {
  const icon = getIconForTaxon(observation.taxonClass);
  const color = COLOR_MAP[observation.taxonClass || 'default'] || COLOR_MAP.default;

  return (
    <Card
      className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onClick}
    >
      <div className="flex gap-3 p-3">
        {/* Photo or Icon */}
        <div className="flex-shrink-0">
          {observation.photoThumbnail ? (
            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
              <Image
                src={observation.photoThumbnail}
                alt={observation.commonName}
                fill
                className="object-cover"
                sizes="80px"
              />
            </div>
          ) : (
            <div
              className="w-20 h-20 rounded-lg flex items-center justify-center text-3xl"
              style={{ backgroundColor: `${color}20`, color }}
            >
              {icon}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm truncate">
                {observation.commonName}
              </h3>
              <p className="text-xs text-muted-foreground italic truncate">
                {observation.scientificName}
              </p>
            </div>
            {observation.isVerified && (
              <Badge variant="secondary" className="flex-shrink-0 text-xs">
                ✓ Verified
              </Badge>
            )}
          </div>

          <div className="mt-2 space-y-1">
            {observation.placeName && (
              <p className="text-xs text-muted-foreground truncate">
                📍 {observation.placeName}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {formatRelativeDate(observation.observedAt)}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Observation } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PhotoCredit, ObservationCredit } from '@/components/attribution/Attribution';
import { formatRelativeDate, parseObservedDate } from '@/lib/utils';
import { getIconForTaxon } from '@/lib/sources/inaturalist';
import { COLOR_MAP } from '@/lib/constants';
import { LICENSES } from '@/lib/licenses';

interface ObservationCardProps {
  observation: Observation;
  onClick?: () => void;
}

export function ObservationCard({ observation, onClick }: ObservationCardProps) {
  const icon = getIconForTaxon(observation.taxonClass);
  const color = COLOR_MAP[observation.taxonClass || 'default'] || COLOR_MAP.default;
  const photo = observation.photos[0];

  return (
    <Card
      className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
      onClick={onClick}
      data-testid="observation-card"
    >
      <div className="flex gap-3 p-3">
        {/* Photo or Icon */}
        <div className="flex-shrink-0">
          {photo ? (
            <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
              <Image
                src={photo.thumbnailUrl}
                alt={`${observation.commonName} photo`}
                fill
                // ND (no-derivatives) photos are letterboxed rather than cropped.
                className={LICENSES[photo.license].derivatives ? 'object-cover' : 'object-contain'}
                sizes="80px"
                referrerPolicy="no-referrer"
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
              <h3 className="font-semibold text-sm truncate">{observation.commonName}</h3>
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

          <div className="mt-1 space-y-0.5">
            {observation.placeName && (
              <p className="text-xs text-muted-foreground truncate">
                📍 {observation.placeName}
                {observation.obscured && ' (obscured)'}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {formatRelativeDate(parseObservedDate(observation.observedOn))}
              {' · '}
              <Link
                href={`/observation/?id=${observation.externalId}`}
                onClick={(e) => e.stopPropagation()}
                className="underline underline-offset-2"
              >
                Details
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Attribution: always visible, never truncated */}
      <div className="px-3 pb-3 space-y-0.5">
        {photo && <PhotoCredit photo={photo} />}
        <ObservationCredit observation={observation} />
      </div>
    </Card>
  );
}

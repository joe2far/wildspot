'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, MapPin, Calendar, User, CheckCircle } from 'lucide-react';
import { Observation } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import { getIconForTaxon } from '@/lib/sources/inaturalist';
import { COLOR_MAP } from '@/lib/constants';

interface ObservationDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function ObservationDetailPage({ params }: ObservationDetailPageProps) {
  const router = useRouter();
  const [observation, setObservation] = useState<Observation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [observationId, setObservationId] = useState<string>('');

  useEffect(() => {
    params.then(p => {
      setObservationId(p.id);
      // In a real app, fetch observation details from API
      // For now, we'll show a placeholder
      setIsLoading(false);
    });
  }, [params]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="h-64 bg-gray-200 rounded-xl animate-pulse-slow" />
          <div className="h-32 bg-gray-200 rounded-xl animate-pulse-slow" />
        </div>
      </div>
    );
  }

  if (!observation) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto text-center py-12">
          <h2 className="text-2xl font-bold">Observation Not Found</h2>
          <p className="text-muted-foreground mt-2">
            This observation could not be loaded.
          </p>
          <Button onClick={() => router.back()} className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const icon = getIconForTaxon(observation.taxonClass);
  const color = COLOR_MAP[observation.taxonClass || 'default'] || COLOR_MAP.default;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft size={20} />
          </Button>
          <h1 className="text-lg font-semibold flex-1 truncate">
            {observation.commonName}
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* Photo */}
        {observation.photoUrl && (
          <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-gray-100">
            <Image
              src={observation.photoUrl}
              alt={observation.commonName}
              fill
              className="object-cover"
            />
          </div>
        )}

        {/* Main Info */}
        <Card className="p-6 space-y-4">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h2 className="text-2xl font-bold">{observation.commonName}</h2>
                <p className="text-muted-foreground italic">{observation.scientificName}</p>
              </div>
              {observation.isVerified && (
                <Badge variant="secondary" className="flex items-center gap-1">
                  <CheckCircle size={14} />
                  Verified
                </Badge>
              )}
            </div>
          </div>

          <div className="grid gap-3">
            <div className="flex items-start gap-3">
              <MapPin size={18} className="text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <div className="font-medium">Location</div>
                <div className="text-sm text-muted-foreground">
                  {observation.placeName || 'Unknown location'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar size={18} className="text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <div className="font-medium">Observed</div>
                <div className="text-sm text-muted-foreground">
                  {formatDate(observation.observedAt)}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <User size={18} className="text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <div className="font-medium">Observer</div>
                <div className="text-sm text-muted-foreground">
                  {observation.observer}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <a
              href={observation.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-primary hover:underline"
            >
              View on iNaturalist
              <ExternalLink size={16} />
            </a>
          </div>
        </Card>

        {/* Photo Attribution */}
        {observation.photoAttribution && (
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">
              Photo: {observation.photoAttribution}
              {observation.photoLicense && ` • ${observation.photoLicense}`}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { ArrowLeft, Calendar, CheckCircle, ExternalLink, MapPin, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ObservationCredit, PhotoCredit, SiteAttribution } from '@/components/attribution/Attribution';
import { describeError, loadObservation } from '@/lib/data';
import { formatDate, parseObservedDate } from '@/lib/utils';

export function ObservationDetail() {
  const idParam = useSearchParams().get('id') ?? '';
  const id = /^\d{1,12}$/.test(idParam) ? Number(idParam) : null;

  const { data: observation, error, isLoading, mutate } = useSWR(
    id ? ['observation', id] : null,
    () => loadObservation(id!),
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link href="/" aria-label="Back to map" className="p-2 rounded-md hover:bg-gray-100">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-lg font-semibold flex-1 truncate">
            {observation?.commonName ?? 'Observation'}
          </h1>
          <SiteAttribution className="text-muted-foreground" />
        </div>
      </header>

      <main className="max-w-2xl w-full mx-auto p-4 space-y-4 flex-1">
        {!id ? (
          <Message title="Observation not found" body="This link doesn't include a valid observation id." />
        ) : error ? (
          <div role="alert">
            <Message title="Couldn't load this observation" body={describeError(error)} />
            <div className="text-center">
              <button type="button" onClick={() => void mutate()} className="mt-2 underline">
                Try again
              </button>
            </div>
          </div>
        ) : isLoading ? (
          <div className="space-y-4">
            <div className="h-64 bg-gray-200 rounded-xl animate-pulse-slow" />
            <div className="h-32 bg-gray-200 rounded-xl animate-pulse-slow" />
          </div>
        ) : !observation ? (
          <Message
            title="Not available in WildSpot"
            body="This observation doesn't exist or isn't openly licensed, so WildSpot doesn't republish it."
            link={`https://www.inaturalist.org/observations/${id}`}
          />
        ) : (
          <>
            {observation.photos.map((photo, index) => (
              <figure key={photo.id} className="space-y-1">
                <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-gray-100">
                  <Image
                    src={photo.url}
                    alt={`${observation.commonName} photo ${index + 1}`}
                    fill
                    className="object-contain"
                    sizes="(max-width: 672px) 100vw, 672px"
                    referrerPolicy="no-referrer"
                    priority={index === 0}
                  />
                </div>
                <figcaption>
                  <PhotoCredit photo={photo} />
                </figcaption>
              </figure>
            ))}

            <Card className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold">{observation.commonName}</h2>
                  <p className="text-muted-foreground italic">{observation.scientificName}</p>
                </div>
                {observation.isVerified && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <CheckCircle size={14} />
                    Research grade
                  </Badge>
                )}
              </div>

              <div className="grid gap-3">
                <Row icon={<MapPin size={18} />} label="Location">
                  {observation.placeName || 'Unknown location'}
                  {observation.obscured && (
                    <span className="block text-amber-700">
                      Location obscured by iNaturalist; the map position is approximate.
                    </span>
                  )}
                </Row>
                <Row icon={<Calendar size={18} />} label="Observed">
                  {formatDate(parseObservedDate(observation.observedOn))}
                </Row>
                <Row icon={<User size={18} />} label="Observer">
                  {observation.observer.name
                    ? `${observation.observer.name} (${observation.observer.login})`
                    : observation.observer.login}
                </Row>
              </div>

              <div className="pt-4 border-t space-y-2">
                <ObservationCredit observation={observation} className="text-xs" />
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
          </>
        )}
      </main>

      <footer className="border-t py-3 text-center text-muted-foreground">
        <SiteAttribution />
      </footer>
    </div>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-muted-foreground mt-0.5 flex-shrink-0">{icon}</span>
      <div>
        <div className="font-medium">{label}</div>
        <div className="text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

function Message({ title, body, link }: { title: string; body: string; link?: string }) {
  return (
    <div className="text-center py-12">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="text-muted-foreground mt-2">{body}</p>
      {link && (
        <a href={link} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block underline">
          Open on iNaturalist
        </a>
      )}
      <div className="mt-4">
        <Link href="/" className="underline">
          Back to the map
        </Link>
      </div>
    </div>
  );
}

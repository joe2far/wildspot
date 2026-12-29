import type { MouseEvent, ReactNode } from 'react';
import type { Observation, PhotoInfo } from '@/types';
import { LICENSES, LicenseCode } from '@/lib/licenses';
import { cn } from '@/lib/utils';

const stop = (event: MouseEvent) => event.stopPropagation();

function ExternalLink({
  href,
  children,
  rel = 'noopener noreferrer',
  className,
}: {
  href: string;
  children: ReactNode;
  rel?: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel={rel}
      onClick={stop}
      className={cn('underline underline-offset-2 hover:text-foreground', className)}
    >
      {children}
    </a>
  );
}

/** Licence label linked to its Creative Commons deed. */
export function LicenseLink({ code, className }: { code: LicenseCode; className?: string }) {
  const license = LICENSES[code];
  return (
    <ExternalLink href={license.url} rel="license noopener noreferrer" className={className}>
      {license.label}
    </ExternalLink>
  );
}

/**
 * Photo credit: iNaturalist's original attribution string (the photographer
 * may differ from the observer) plus the photo's own licence.
 */
export function PhotoCredit({ photo, className }: { photo: PhotoInfo; className?: string }) {
  return (
    <p className={cn('text-[11px] leading-snug text-muted-foreground', className)} data-testid="photo-credit">
      <span>Photo: {photo.attribution}</span>
      {' · '}
      <LicenseLink code={photo.license} />
    </p>
  );
}

/** Observer, observation licence and link to the original observation. */
export function ObservationCredit({
  observation,
  className,
}: {
  observation: Observation;
  className?: string;
}) {
  const { observer } = observation;
  return (
    <p className={cn('text-[11px] leading-snug text-muted-foreground', className)} data-testid="observation-credit">
      Observed by{' '}
      <ExternalLink href={observer.profileUrl}>{observer.name || observer.login}</ExternalLink>
      {' · '}Observation <LicenseLink code={observation.observationLicense} />
      {' · '}
      <ExternalLink href={observation.sourceUrl}>View on iNaturalist</ExternalLink>
    </p>
  );
}

/** "Data from iNaturalist" (and optionally OpenStreetMap) credit for page chrome. */
export function SiteAttribution({
  includeOsm = false,
  className,
}: {
  includeOsm?: boolean;
  className?: string;
}) {
  return (
    <p className={cn('text-xs', className)} data-testid="site-attribution">
      Data from{' '}
      <ExternalLink href="https://www.inaturalist.org">iNaturalist</ExternalLink>
      {includeOsm && (
        <>
          {' · Map © '}
          <ExternalLink href="https://www.openstreetmap.org/copyright">OpenStreetMap</ExternalLink>
          {' contributors'}
        </>
      )}
    </p>
  );
}

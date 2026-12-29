import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import observationsFixture from '../fixtures/observations.json';
import taxaFixture from '../fixtures/taxa-autocomplete.json';
import {
  toInatObservationParams,
  transformObservations,
  transformSearchResult,
  normalizeObservationQuery,
} from '@/lib/sources/inaturalist';
import { LICENSES, allowedLicense, normalizeLicense, parseAllowedLicenses } from '@/lib/licenses';
import { ObservationCard } from '@/components/observations/ObservationCard';
import { SiteAttribution } from '@/components/attribution/Attribution';
import type { iNatObservation, iNatTaxon } from '@/types';

const raw = observationsFixture.results as unknown as iNatObservation[];

describe('licence handling', () => {
  it('normalises codes and treats null/unknown as all rights reserved', () => {
    expect(normalizeLicense('CC-BY-NC')).toBe('cc-by-nc');
    expect(normalizeLicense(null)).toBeNull();
    expect(normalizeLicense('')).toBeNull();
    expect(normalizeLicense('all-rights-reserved')).toBeNull();
    expect(normalizeLicense('gpl')).toBeNull();
  });

  it('links every licence to a Creative Commons deed', () => {
    for (const info of Object.values(LICENSES)) {
      expect(info.url).toMatch(/^https:\/\/creativecommons\.org\/(licenses|publicdomain)\//);
    }
    expect(LICENSES['cc-by-nc'].url).toBe('https://creativecommons.org/licenses/by-nc/4.0/');
    expect(LICENSES.cc0.url).toBe('https://creativecommons.org/publicdomain/zero/1.0/');
  });

  it('can be narrowed to commercial-friendly licences', () => {
    const allowed = parseAllowedLicenses('cc0, CC-BY ,cc-by-sa,bogus');
    expect(allowed).toEqual(['cc0', 'cc-by', 'cc-by-sa']);
    expect(allowedLicense('cc-by-nc', allowed)).toBeNull();
    expect(parseAllowedLicenses('nonsense')).toHaveLength(7);
  });

  it('asks the API for openly licensed observations and photos only', () => {
    const q = normalizeObservationQuery({ lat: 53.349812, lng: -6.260312, radius: 10 })!;
    const params = toInatObservationParams(q);
    expect(params.license).toBe('cc0,cc-by,cc-by-sa,cc-by-nd,cc-by-nc,cc-by-nc-sa,cc-by-nc-nd');
    expect(params.photo_license).toBe(params.license);
    // coordinates are rounded to ~1 km before leaving the app
    expect(params.lat).toBe(53.35);
    expect(params.lng).toBe(-6.26);
  });
});

describe('observation filtering', () => {
  const { observations, excluded } = transformObservations(raw);
  const byId = Object.fromEntries(observations.map((o) => [o.externalId, o]));

  it('drops all-rights-reserved observations and ones without public coordinates', () => {
    expect(Object.keys(byId).sort()).toEqual(['1001', '1002', '1003']);
    expect(excluded).toBe(2);
  });

  it('drops photos that are all rights reserved or have unsafe URLs', () => {
    expect(byId['1002'].photos.map((p) => p.id)).toEqual([502]);
    expect(byId['1003'].photos).toEqual([]);
  });

  it("keeps the photo's own licence and original attribution string", () => {
    const photo = byId['1001'].photos[0];
    expect(photo.license).toBe('cc-by-nc');
    expect(photo.attribution).toBe('(c) Photo Grapher, some rights reserved (CC BY-NC)');
    expect(photo.url).toBe('https://inaturalist-open-data.s3.amazonaws.com/photos/501/medium.jpg');
    expect(byId['1001'].observationLicense).toBe('cc-by');
  });

  it('marks obscured observations and only uses public accuracy', () => {
    expect(byId['1002'].obscured).toBe(true);
    expect(byId['1002'].accuracy).toBe(28000);
    expect(byId['1001'].obscured).toBe(false);
  });

  it('builds links from ids rather than trusting API-provided URLs', () => {
    expect(byId['1001'].sourceUrl).toBe('https://www.inaturalist.org/observations/1001');
    expect(byId['1001'].observer.profileUrl).toBe('https://www.inaturalist.org/people/fox_watcher');
  });

  it('uses uncropped thumbnails for no-derivatives photos', () => {
    const nd = transformObservations([
      { ...raw[0], photos: [{ ...raw[0].photos![0], license_code: 'cc-by-nd' }] },
    ]).observations[0];
    expect(nd.photos[0].thumbnailUrl).toBe('https://inaturalist-open-data.s3.amazonaws.com/photos/501/small.jpg');
  });

  it('filters search thumbnails (default_photo) by licence too', () => {
    const results = (taxaFixture.results as unknown as iNatTaxon[]).map((t) => transformSearchResult(t));
    expect(results[0].photo?.license).toBe('cc-by');
    expect(results[0].photo?.attribution).toContain('Taxon Photographer');
    expect(results[1].photo).toBeNull();
  });
});

describe('visible attribution', () => {
  const { observations } = transformObservations(raw);

  it('observation card shows photo credit, photo licence, observer and observation licence', () => {
    render(<ObservationCard observation={observations[0]} />);
    const photoCredit = screen.getByTestId('photo-credit');
    expect(photoCredit).toHaveTextContent('Photo: (c) Photo Grapher, some rights reserved (CC BY-NC)');
    expect(within(photoCredit).getByRole('link', { name: 'CC BY-NC' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-nc/4.0/'
    );

    const obsCredit = screen.getByTestId('observation-credit');
    expect(within(obsCredit).getByRole('link', { name: 'Fiona Watcher' })).toHaveAttribute(
      'href',
      'https://www.inaturalist.org/people/fox_watcher'
    );
    expect(within(obsCredit).getByRole('link', { name: 'CC BY' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by/4.0/'
    );
    expect(within(obsCredit).getByRole('link', { name: 'View on iNaturalist' })).toHaveAttribute(
      'href',
      'https://www.inaturalist.org/observations/1001'
    );
  });

  it('falls back to the login when the observer has no display name', () => {
    render(<ObservationCard observation={observations[1]} />);
    expect(within(screen.getByTestId('observation-credit')).getByRole('link', { name: 'robin_r' })).toBeTruthy();
  });

  it('renders untrusted names as text', () => {
    const { container } = render(<ObservationCard observation={observations[2]} />);
    expect(container.querySelector('b')).toBeNull();
    expect(container.textContent).toContain('<b onmouseover=alert(1)>Mallard</b>');
  });

  it('site attribution links to iNaturalist and OpenStreetMap', () => {
    render(<SiteAttribution includeOsm />);
    expect(screen.getByRole('link', { name: 'iNaturalist' })).toHaveAttribute('href', 'https://www.inaturalist.org');
    expect(screen.getByRole('link', { name: 'OpenStreetMap' })).toHaveAttribute(
      'href',
      'https://www.openstreetmap.org/copyright'
    );
  });
});

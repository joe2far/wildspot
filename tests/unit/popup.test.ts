import { describe, expect, it } from 'vitest';
import observationsFixture from '../fixtures/observations.json';
import { buildPopupContent } from '@/components/map/popup';
import { transformObservation } from '@/lib/sources/inaturalist';
import type { Observation, iNatObservation } from '@/types';

const fixtures = observationsFixture.results as unknown as iNatObservation[];
const fox = transformObservation(fixtures[0])!;

function hostile(): Observation {
  return {
    ...fox,
    commonName: '<img src=x onerror="window.__xss=1">',
    scientificName: '<script>window.__xss=2</script>',
    placeName: '"><svg onload=alert(1)>',
    observer: { ...fox.observer, name: '<b>bold</b>', profileUrl: 'javascript:alert(1)' },
    sourceUrl: 'data:text/html,<script>alert(1)</script>',
    photos: [{ ...fox.photos[0], thumbnailUrl: 'javascript:alert(1)', attribution: '<a href="javascript:alert(1)">x</a>' }],
  };
}

describe('map popup (XSS regression)', () => {
  it('renders untrusted iNaturalist strings as text, never markup', () => {
    const el = buildPopupContent(hostile(), '/observation/?id=1001');
    expect(el.querySelector('script')).toBeNull();
    expect(el.querySelector('svg')).toBeNull();
    expect(el.querySelector('b')).toBeNull();
    expect(el.querySelectorAll('img')).toHaveLength(0); // unsafe photo URL dropped
    expect(el.textContent).toContain('<img src=x onerror="window.__xss=1">');
    expect(el.textContent).toContain('"><svg onload=alert(1)>');
    expect(el.innerHTML).not.toMatch(/<img|<script|<svg/);
    for (const node of Array.from(el.querySelectorAll('*'))) {
      for (const attr of Array.from(node.attributes)) {
        expect(attr.name.startsWith('on')).toBe(false);
      }
    }
  });

  it('only emits http(s) links (or the internal detail link)', () => {
    const el = buildPopupContent(hostile(), '/observation/?id=1001');
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    for (const href of hrefs) {
      expect(href).toMatch(/^(https?:\/\/|\/observation\/)/);
    }
    expect(el.textContent).toContain('View on iNaturalist'); // shown as text when URL unsafe
  });

  it('shows photo attribution, licences and observer for a normal observation', () => {
    const el = buildPopupContent(fox, '/wildspot/observation/?id=1001');
    expect(el.textContent).toContain('Photo: (c) Photo Grapher, some rights reserved (CC BY-NC)');
    expect(el.textContent).toContain('Observed by Fiona Watcher');
    const links = Object.fromEntries(Array.from(el.querySelectorAll('a')).map((a) => [a.textContent, a.href]));
    expect(links['CC BY-NC']).toBe('https://creativecommons.org/licenses/by-nc/4.0/');
    expect(links['CC BY']).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(links['Fiona Watcher']).toBe('https://www.inaturalist.org/people/fox_watcher');
    expect(links['View on iNaturalist']).toBe('https://www.inaturalist.org/observations/1001');
    expect(el.querySelector('img')?.getAttribute('src')).toBe(
      'https://inaturalist-open-data.s3.amazonaws.com/photos/501/square.jpg'
    );
  });

  it('flags obscured locations', () => {
    const robin = transformObservation(fixtures[1])!;
    expect(buildPopupContent(robin, '/x').textContent).toContain('Location obscured');
  });
});

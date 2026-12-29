import type { Observation } from '@/types';
import { LICENSES } from '@/lib/licenses';
import { safeHttpUrl } from '@/lib/safe-url';

/**
 * Build a Leaflet popup for an observation as DOM nodes.
 *
 * All iNaturalist-supplied strings are written with textContent and every URL
 * goes through safeHttpUrl, so untrusted data can never become markup.
 * `detailHref` is an app-internal link (already basePath-prefixed).
 */
export function buildPopupContent(obs: Observation, detailHref: string, doc: Document = document): HTMLElement {
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const link = (href: string | null, text: string, rel = 'noopener noreferrer') => {
    if (!href) return doc.createTextNode(text);
    const a = el('a', 'underline', text);
    a.href = href;
    a.target = '_blank';
    a.rel = rel;
    return a;
  };

  const root = el('div', 'wildspot-popup p-1 space-y-1');
  root.dataset.testid = 'map-popup';
  root.append(el('div', 'font-semibold', obs.commonName));
  root.append(el('div', 'text-xs text-gray-600 italic', obs.scientificName));

  const photo = obs.photos[0];
  const photoSrc = photo ? safeHttpUrl(photo.thumbnailUrl) : null;
  if (photo && photoSrc) {
    const img = el('img', 'w-full mt-1 rounded');
    img.src = photoSrc;
    img.alt = `${obs.commonName} photo`;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    root.append(img);

    const credit = el('div', 'text-[11px] text-gray-600');
    credit.append(`Photo: ${photo.attribution} · `);
    credit.append(link(LICENSES[photo.license].url, LICENSES[photo.license].label, 'license noopener noreferrer'));
    root.append(credit);
  }

  const observed = el('div', 'text-[11px] text-gray-600');
  observed.append('Observed by ');
  observed.append(link(safeHttpUrl(obs.observer.profileUrl), obs.observer.name || obs.observer.login));
  observed.append(' · Observation ');
  const obsLicense = LICENSES[obs.observationLicense];
  observed.append(link(obsLicense.url, obsLicense.label, 'license noopener noreferrer'));
  root.append(observed);

  const place = el('div', 'text-xs text-gray-500', obs.placeName || 'Unknown location');
  root.append(place);
  if (obs.obscured) {
    root.append(el('div', 'text-[11px] text-amber-700', 'Location obscured by iNaturalist'));
  }

  const links = el('div', 'text-xs flex gap-3 pt-1');
  const details = el('a', 'underline font-medium', 'Details');
  details.href = detailHref;
  links.append(details);
  links.append(link(safeHttpUrl(obs.sourceUrl), 'View on iNaturalist'));
  root.append(links);

  return root;
}

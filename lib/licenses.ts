/**
 * Creative Commons licence handling for iNaturalist content.
 *
 * iNaturalist reports licences as lower-case codes (e.g. "cc-by-nc"); a null
 * or missing code means "all rights reserved" and must not be republished.
 * iNaturalist's current licences are version 4.0, so deeds link to 4.0.
 */

export const OPEN_LICENSE_CODES = [
  'cc0',
  'cc-by',
  'cc-by-sa',
  'cc-by-nd',
  'cc-by-nc',
  'cc-by-nc-sa',
  'cc-by-nc-nd',
] as const;

export type LicenseCode = (typeof OPEN_LICENSE_CODES)[number];

interface LicenseInfo {
  label: string;
  url: string;
  /** True if commercial use is permitted (no NC term). */
  commercial: boolean;
  /** True if adaptations are permitted (no ND term). */
  derivatives: boolean;
}

export const LICENSES: Record<LicenseCode, LicenseInfo> = {
  cc0: {
    label: 'CC0',
    url: 'https://creativecommons.org/publicdomain/zero/1.0/',
    commercial: true,
    derivatives: true,
  },
  'cc-by': {
    label: 'CC BY',
    url: 'https://creativecommons.org/licenses/by/4.0/',
    commercial: true,
    derivatives: true,
  },
  'cc-by-sa': {
    label: 'CC BY-SA',
    url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    commercial: true,
    derivatives: true,
  },
  'cc-by-nd': {
    label: 'CC BY-ND',
    url: 'https://creativecommons.org/licenses/by-nd/4.0/',
    commercial: true,
    derivatives: false,
  },
  'cc-by-nc': {
    label: 'CC BY-NC',
    url: 'https://creativecommons.org/licenses/by-nc/4.0/',
    commercial: false,
    derivatives: true,
  },
  'cc-by-nc-sa': {
    label: 'CC BY-NC-SA',
    url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    commercial: false,
    derivatives: true,
  },
  'cc-by-nc-nd': {
    label: 'CC BY-NC-ND',
    url: 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
    commercial: false,
    derivatives: false,
  },
};

/** Normalise an iNaturalist licence code; returns null for unknown/ARR. */
export function normalizeLicense(code: unknown): LicenseCode | null {
  if (typeof code !== 'string') return null;
  const normalized = code.trim().toLowerCase();
  return (OPEN_LICENSE_CODES as readonly string[]).includes(normalized)
    ? (normalized as LicenseCode)
    : null;
}

/**
 * Licences WildSpot will display. Defaults to every CC licence plus CC0.
 * NEXT_PUBLIC_INAT_LICENSES (comma-separated codes) can narrow this, e.g. to
 * "cc0,cc-by,cc-by-sa" if the site ever becomes commercial.
 */
export function parseAllowedLicenses(value: string | undefined): LicenseCode[] {
  if (!value) return [...OPEN_LICENSE_CODES];
  const parsed = value
    .split(',')
    .map(normalizeLicense)
    .filter((code): code is LicenseCode => code !== null);
  return parsed.length > 0 ? Array.from(new Set(parsed)) : [...OPEN_LICENSE_CODES];
}

export const ALLOWED_LICENSES: readonly LicenseCode[] = parseAllowedLicenses(
  process.env.NEXT_PUBLIC_INAT_LICENSES
);

/** Returns the normalised code if it is open AND allowed, else null. */
export function allowedLicense(
  code: unknown,
  allowed: readonly LicenseCode[] = ALLOWED_LICENSES
): LicenseCode | null {
  const normalized = normalizeLicense(code);
  return normalized && allowed.includes(normalized) ? normalized : null;
}

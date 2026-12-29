/**
 * Returns a normalised URL string only if `value` is an absolute http(s) URL.
 * Anything else (javascript:, data:, relative paths, garbage) returns null.
 * Use for every URL that originates from third-party data.
 */
export function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return url.href;
  } catch {
    return null;
  }
}

/**
 * iNaturalist photo URLs end in "/square.jpg" etc. Swap the size segment.
 * Returns null for unsafe URLs.
 */
export function inatPhotoSize(
  url: unknown,
  size: 'square' | 'small' | 'medium' | 'large'
): string | null {
  const safe = safeHttpUrl(url);
  if (!safe) return null;
  return safe.replace(
    /\/(square|thumb|small|medium|large|original)\.(jpe?g|png|gif|webp)(\?.*)?$/i,
    `/${size}.$2$3`
  );
}

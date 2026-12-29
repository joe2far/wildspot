import { describe, expect, it } from 'vitest';
import { inatPhotoSize, safeHttpUrl } from '@/lib/safe-url';
import { parseObservedDate, formatDate } from '@/lib/utils';

describe('safeHttpUrl', () => {
  it.each([
    ['https://static.inaturalist.org/a.jpg', 'https://static.inaturalist.org/a.jpg'],
    ['http://example.org/x', 'http://example.org/x'],
    ['javascript:alert(1)', null],
    ['JaVaScRiPt:alert(1)', null],
    ['data:image/png;base64,AAAA', null],
    ['//evil.example/x.jpg', null],
    ['/relative.jpg', null],
    ['', null],
    [undefined, null],
    [42, null],
  ])('%s -> %s', (input, expected) => {
    expect(safeHttpUrl(input)).toBe(expected);
  });

  it('swaps iNaturalist photo sizes', () => {
    expect(inatPhotoSize('https://static.inaturalist.org/photos/1/square.jpeg?123', 'medium')).toBe(
      'https://static.inaturalist.org/photos/1/medium.jpeg?123'
    );
    expect(inatPhotoSize('javascript:alert(1)//square.jpg', 'medium')).toBeNull();
  });
});

describe('dates', () => {
  it('parses date-only strings as local calendar dates', () => {
    expect(formatDate(parseObservedDate('2026-05-01'))).toBe('May 1, 2026');
    expect(parseObservedDate('not a date')).toBeNull();
    expect(formatDate(null)).toBe('Unknown date');
  });
});

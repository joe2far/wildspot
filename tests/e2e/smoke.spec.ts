import { expect, test, type Page } from '@playwright/test';
// Plain CommonJS helper shared with the local mock API server.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PNG, respond } = require('./inat-mock.cjs') as {
  PNG: Buffer;
  respond: (pathname: string) => { status: number; body: unknown };
};

const PHOTO_HOSTS = new Set(['inaturalist-open-data.s3.amazonaws.com', 'static.inaturalist.org']);

interface NetworkLog {
  inatApi: string[];
  tiles: string[];
  photos: string[];
  blocked: string[];
}

/**
 * Mock every external host. iNaturalist API -> fixtures, OSM tiles and photos
 * -> a 1x1 PNG, anything else -> aborted and recorded. Nothing leaves the machine.
 */
async function mockNetwork(page: Page, options: { inatStatus?: number } = {}): Promise<NetworkLog> {
  const log: NetworkLog = { inatApi: [], tiles: [], photos: [], blocked: [] };
  await page.context().route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return route.continue();

    if (url.hostname === 'api.inaturalist.org') {
      log.inatApi.push(url.href);
      if (options.inatStatus) {
        return route.fulfill({
          status: options.inatStatus,
          headers: { 'Retry-After': '1', 'Access-Control-Allow-Origin': '*' },
          body: 'Too Many Requests',
        });
      }
      const { status, body } = respond(url.pathname);
      return route.fulfill({
        status,
        contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify(body),
      });
    }
    if (url.hostname === 'tile.openstreetmap.org') {
      log.tiles.push(url.href);
      return route.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    }
    if (PHOTO_HOSTS.has(url.hostname)) {
      log.photos.push(url.href);
      return route.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    }
    log.blocked.push(url.href);
    return route.abort();
  });
  return log;
}

/** True if the element's centre is not covered by another element (e.g. the bottom sheet). */
async function isOnTop(page: Page, testId: string, scope = 'body') {
  return page.evaluate(
    ({ testId, scope }) => {
      const el = document.querySelector(`${scope} [data-testid="${testId}"]`);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return Boolean(hit && (el === hit || el.contains(hit)));
    },
    { testId, scope }
  );
}

test.describe('main map page', () => {
  test('renders map, mocked observations and attribution', async ({ page }, testInfo) => {
    const log = await mockNetwork(page);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('./');

    // Map with (mocked) OSM tiles and markers/clusters
    await expect(page.locator('.leaflet-container')).toBeVisible();
    await expect(page.locator('img.leaflet-tile-loaded').first()).toBeAttached();
    await expect(page.locator('.wildlife-marker, .marker-cluster').first()).toBeVisible();
    await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenStreetMap');

    // Only the three openly licensed observations with public coordinates
    await expect(page.getByTestId('observation-status')).toHaveText('3 observations found');
    const cards = page.getByTestId('observation-card');
    await expect(cards).toHaveCount(3);
    await expect(page.getByText('Eurasian Otter (all rights reserved)')).toHaveCount(0);
    await expect(page.getByText('Hidden Hedgehog')).toHaveCount(0);

    // Photo + observation attribution on the card
    const fox = cards.filter({ hasText: 'Red Fox' });
    await expect(fox.getByTestId('photo-credit')).toContainText('(c) Photo Grapher, some rights reserved (CC BY-NC)');
    await expect(fox.getByRole('link', { name: 'CC BY-NC' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-nc/4.0/'
    );
    await expect(fox.getByRole('link', { name: 'Fiona Watcher' })).toHaveAttribute(
      'href',
      'https://www.inaturalist.org/people/fox_watcher'
    );

    // Hostile strings render as text, nothing executes
    await expect(cards.filter({ hasText: '<b onmouseover=alert(1)>Mallard</b>' })).toHaveCount(1);
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();

    // "Data from iNaturalist" is visible and not covered by the map or bottom sheet
    const site = page.locator('header').getByTestId('site-attribution');
    await expect(site.getByRole('link', { name: 'iNaturalist' })).toHaveAttribute('href', 'https://www.inaturalist.org');
    await expect(site).toBeInViewport();
    expect(await isOnTop(page, 'site-attribution', 'header')).toBe(true);

    // Network: tiles and photos were mocked; nothing else external was attempted
    expect(log.tiles.length).toBeGreaterThan(0);
    expect(log.photos.length).toBeGreaterThan(0);
    expect(log.blocked).toEqual([]);
    if (testInfo.project.name === 'static') {
      // direct mode: browser calls iNaturalist with licence filters, coordinates rounded
      const url = new URL(log.inatApi.find((u) => u.includes('/v1/observations?'))!);
      expect(url.searchParams.get('license')).toContain('cc-by');
      expect(url.searchParams.get('photo_license')).toContain('cc0');
      expect(url.searchParams.get('lat')).toBe('53.35');
    } else {
      // proxy mode: the browser never talks to iNaturalist directly
      expect(log.inatApi).toEqual([]);
    }
    expect(errors).toEqual([]);
  });

  test('map popup shows attribution and escapes untrusted data', async ({ page }) => {
    await mockNetwork(page);
    await page.goto('./');
    await expect(page.getByTestId('observation-card')).toHaveCount(3);

    // Centre on the fox (zoom 15 separates it from nearby markers), then open its popup.
    await page.getByTestId('observation-card').filter({ hasText: 'Red Fox' }).locator('h3').click();
    const marker = page.locator('.leaflet-marker-icon[title="Red Fox"]');
    await expect(marker).toBeVisible();
    await page.waitForTimeout(1200); // let the debounced re-query settle
    await marker.click();

    const popup = page.getByTestId('map-popup');
    await expect(popup).toBeVisible();
    await expect(popup).toContainText('Photo: (c) Photo Grapher, some rights reserved (CC BY-NC)');
    await expect(popup.getByRole('link', { name: 'CC BY-NC' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-nc/4.0/'
    );
    await expect(popup).toContainText('Observed by Fiona Watcher');
    await expect(popup.getByRole('link', { name: 'View on iNaturalist' })).toHaveAttribute(
      'href',
      'https://www.inaturalist.org/observations/1001'
    );
    await expect(popup.getByRole('link', { name: 'Details' })).toHaveAttribute('href', /\/observation\/\?id=1001$/);
  });

  test('search thumbnails carry their own licence and hide unlicensed photos', async ({ page }) => {
    await mockNetwork(page);
    await page.goto('./');
    await page.getByRole('searchbox', { name: 'Search species' }).fill('fox');

    const results = page.getByTestId('search-results');
    await expect(results.locator('li')).toHaveCount(2);
    const red = results.locator('li').filter({ hasText: 'Red Fox' });
    await expect(red.locator('img')).toHaveCount(1);
    await expect(red.getByTestId('photo-credit')).toContainText('(c) Taxon Photographer, some rights reserved (CC BY)');
    await expect(red.getByRole('link', { name: 'CC BY' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/');
    const arctic = results.locator('li').filter({ hasText: 'Arctic Fox' });
    await expect(arctic.locator('img')).toHaveCount(0);
  });

  test('observation detail page shows photo and observation attribution', async ({ page }) => {
    const log = await mockNetwork(page);
    await page.goto('observation/?id=1001');

    await expect(page.getByRole('heading', { name: 'Red Fox', level: 2 })).toBeVisible();
    await expect(page.getByTestId('photo-credit')).toContainText('(c) Photo Grapher, some rights reserved (CC BY-NC)');
    const credit = page.getByTestId('observation-credit');
    await expect(credit.getByRole('link', { name: 'CC BY' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/');
    await expect(page.getByTestId('site-attribution').first()).toContainText('Data from iNaturalist');
    expect(log.blocked).toEqual([]);
  });

  test('all-rights-reserved observation is not republished on the detail page', async ({ page }) => {
    await mockNetwork(page);
    await page.goto('observation/?id=1004');
    await expect(page.getByRole('heading', { name: 'Not available in WildSpot' })).toBeVisible();
    await expect(page.getByText('ARR Person')).toHaveCount(0);
  });

  test('rate limiting shows a visible error instead of zero results', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'static', 'browser-side 429 only applies to direct mode');
    test.setTimeout(60_000);
    const log = await mockNetwork(page, { inatStatus: 429 });
    await page.goto('./');
    await expect(page.getByTestId('observations-error')).toContainText('rate limiting', { timeout: 30_000 });
    await expect(page.getByTestId('observation-status')).toHaveText('Could not load observations');
    // 1 attempt + 3 retries, not an unbounded loop
    expect(log.inatApi.filter((u) => u.includes('/v1/observations?')).length).toBe(4);
  });
});

test.describe('site URLs and metadata', () => {
  // Static builds follow BASE_PATH (same value as the build); the server build is at the root.
  function expectedSite(projectName: string) {
    const base = projectName === 'static' ? (process.env.BASE_PATH ?? '').replace(/\/+$/, '') : '';
    const origin = base === '/wildspot' ? 'https://joe2far.github.io' : 'https://wildspotmap.com';
    return { base, home: `${origin}${base}/` };
  }

  test('home page has canonical and Open Graph URLs for its site', async ({ page }, testInfo) => {
    const { home } = expectedSite(testInfo.project.name);
    await mockNetwork(page);
    await page.goto('./');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', home);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', home);
    // No analytics beacon unless NEXT_PUBLIC_CF_BEACON_TOKEN was set at build time.
    await expect(page.locator('script[data-cf-beacon]')).toHaveCount(0);
  });

  test('observation page does not claim the home page as canonical', async ({ page }) => {
    await mockNetwork(page);
    await page.goto('observation/?id=1001');
    await expect(page.getByRole('heading', { name: 'Red Fox', level: 2 })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('meta[property="og:url"]')).toHaveCount(0);
  });

  test('manifest start_url and scope match the base path', async ({ page }, testInfo) => {
    const { base } = expectedSite(testInfo.project.name);
    const response = await page.request.get('manifest.webmanifest');
    expect(response.ok()).toBe(true);
    const manifest = await response.json();
    expect(manifest.start_url).toBe(`${base}/`);
    expect(manifest.scope).toBe(`${base}/`);
    const expected = [
      ['icon-192.png', '192x192', 'any'],
      ['icon-512.png', '512x512', 'any'],
      ['icon-maskable-192.png', '192x192', 'maskable'],
      ['icon-maskable-512.png', '512x512', 'maskable'],
    ];
    expect(manifest.icons).toEqual(
      expected.map(([file, sizes, purpose]) => ({
        src: `${base}/icons/${file}`,
        sizes,
        type: 'image/png',
        purpose,
      }))
    );
    for (const icon of manifest.icons) {
      const res = await page.request.get(new URL(icon.src, response.url()).href);
      expect(res.ok()).toBe(true);
      expect(res.headers()['content-type']).toContain('image/png');
    }
  });
});

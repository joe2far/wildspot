#!/usr/bin/env node
/**
 * Fixture responder for iNaturalist API paths, shared by:
 * - the Playwright browser route mock (static/direct mode), and
 * - a tiny local HTTP mock API the Next server talks to in proxy mode
 *   (run: node tests/e2e/inat-mock.cjs <port>, set INAT_API_BASE=http://127.0.0.1:<port>/v1).
 */
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const load = (name) => JSON.parse(readFileSync(join(__dirname, '..', 'fixtures', name), 'utf8'));
const observations = load('observations.json');
const taxa = load('taxa-autocomplete.json');

/** @returns {{ status: number, body: unknown }} */
function respond(pathname) {
  const path = pathname.replace(/^\/v1/, '');
  if (path === '/observations') return { status: 200, body: observations };
  const single = /^\/observations\/(\d+)$/.exec(path);
  if (single) {
    const found = observations.results.filter((o) => String(o.id) === single[1]);
    return { status: 200, body: { total_results: found.length, page: 1, per_page: 1, results: found } };
  }
  if (path === '/taxa/autocomplete') return { status: 200, body: taxa };
  return { status: 404, body: { error: 'not mocked' } };
}

// 1x1 transparent PNG used for photos and map tiles.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

module.exports = { respond, PNG };

if (require.main === module) {
  const port = Number(process.argv[2] ?? 4312);
  createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/health') {
      res.writeHead(200).end('ok');
      return;
    }
    const { status, body } = respond(url.pathname);
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  }).listen(port, '127.0.0.1', () => console.log(`iNaturalist mock on http://127.0.0.1:${port}/v1`));
}

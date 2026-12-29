#!/usr/bin/env node
/**
 * Post-build step for `npm run build:pages`. Next copies public/CNAME into
 * out/, which GitHub Pages reads as the custom domain (wildspotmap.com).
 *
 * - Root build (BASE_PATH unset/empty): checks out/CNAME is present.
 * - Legacy build (e.g. BASE_PATH=/wildspot, the joe2far.github.io/wildspot
 *   project-site layout): removes out/CNAME. Publishing a CNAME with a
 *   sub-path build would point the custom domain at pages that expect
 *   /wildspot/ URLs, so a rollback build must not carry it.
 *
 *   node scripts/pages-cname.mjs [--dir out]
 */
import { readFile, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const dirArg = process.argv.indexOf('--dir');
const outDir = resolve(dirArg > -1 ? process.argv[dirArg + 1] : 'out');
const cnamePath = join(outDir, 'CNAME');
const basePath = (process.env.BASE_PATH || '').replace(/\/+$/, '');

if (basePath) {
  await rm(cnamePath, { force: true });
  console.log(`pages-cname: BASE_PATH=${basePath}, removed CNAME from ${outDir} (legacy project-site build)`);
} else {
  let domain;
  try {
    domain = (await readFile(cnamePath, 'utf8')).trim();
  } catch {
    console.error(`pages-cname: ${cnamePath} is missing; public/CNAME should be copied into the export`);
    process.exit(1);
  }
  if (!domain) {
    console.error(`pages-cname: ${cnamePath} is empty`);
    process.exit(1);
  }
  console.log(`pages-cname: ${cnamePath} -> ${domain}`);
}

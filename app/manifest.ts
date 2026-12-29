import type { MetadataRoute } from 'next';
import { withBasePath } from '@/lib/config';

// Generated at build time so start_url/scope/icons include the basePath
// (none for https://wildspotmap.com; /wildspot for the legacy project-site build).
export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'WildSpot - Wildlife & Nature Discovery Map',
    short_name: 'WildSpot',
    description: 'Discover wildlife and nature around you, using openly licensed observations from iNaturalist.',
    start_url: withBasePath('/'),
    scope: withBasePath('/'),
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#16a34a',
    categories: ['education', 'lifestyle', 'navigation'],
    icons: [
      {
        src: withBasePath('/favicon.svg'),
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}

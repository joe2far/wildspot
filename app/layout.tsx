import type { Metadata, Viewport } from 'next';
import { CloudflareWebAnalytics } from '@/components/analytics/CloudflareWebAnalytics';
import { SITE_ORIGIN, withBasePath } from '@/lib/config';
import './globals.css';

const TITLE = 'WildSpot - Wildlife & Nature Discovery Map';
const DESCRIPTION =
  'Discover wildlife and nature around you. Explore openly licensed iNaturalist observations on an interactive map.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // https://wildspotmap.com, or https://joe2far.github.io for the legacy
  // /wildspot build. Relative metadata URLs below resolve against it.
  metadataBase: new URL(SITE_ORIGIN),
  // Pages inherit these; pages whose URL differs override them.
  alternates: { canonical: withBasePath('/') },
  openGraph: {
    type: 'website',
    siteName: 'WildSpot',
    title: TITLE,
    description: DESCRIPTION,
    url: withBasePath('/'),
  },
  // Metadata URLs are not basePath-prefixed automatically, so prefix them here.
  manifest: withBasePath('/manifest.webmanifest'),
  icons: {
    icon: [{ url: withBasePath('/favicon.svg'), type: 'image/svg+xml' }],
    apple: [{ url: withBasePath('/apple-touch-icon.png'), sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'WildSpot',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#16a34a',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        {children}
        <CloudflareWebAnalytics />
      </body>
    </html>
  );
}

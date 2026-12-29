import type { Metadata, Viewport } from 'next';
import { withBasePath } from '@/lib/config';
import './globals.css';

export const metadata: Metadata = {
  title: 'WildSpot - Wildlife & Nature Discovery Map',
  description:
    'Discover wildlife and nature around you. Explore openly licensed iNaturalist observations on an interactive map.',
  // Metadata URLs are not basePath-prefixed automatically, so prefix them here.
  manifest: withBasePath('/manifest.webmanifest'),
  icons: {
    icon: [{ url: withBasePath('/favicon.svg'), type: 'image/svg+xml' }],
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
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}

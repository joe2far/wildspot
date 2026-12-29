import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ObservationDetail } from './ObservationDetail';

export const metadata: Metadata = {
  title: 'Observation - WildSpot',
  // The observation id is in ?id= and loaded client-side, so a static
  // canonical/og:url would collapse every observation onto one URL (or the
  // home page, inherited from the layout). Omit both here.
  alternates: { canonical: null },
  openGraph: { type: 'website', siteName: 'WildSpot', title: 'Observation - WildSpot' },
};

// Static page; the observation id comes from ?id= and is loaded client-side,
// so this works in both the static export and the server build.
export default function ObservationPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ObservationDetail />
    </Suspense>
  );
}

function DetailSkeleton() {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="h-64 bg-gray-200 rounded-xl animate-pulse-slow" />
        <div className="h-32 bg-gray-200 rounded-xl animate-pulse-slow" />
      </div>
    </div>
  );
}

# Technical Decisions for WildSpot MVP

> **Update 29 Dec 2026 (launch readiness, branch `feat/launch-ready`):** some MVP decisions below are superseded.
> - **Hosting:** Vercel is no longer the plan. There are two build modes: a server build (Railway) and a static export (GitHub Pages). See README "Architecture".
> - **Data access:** a shared polite client (`lib/inat/client.ts`) is used both from the browser (static) and from `/api/*` proxy routes (server).
> - **Rate limits:** the "60 req/min" figure is replaced by iNaturalist's guidance of about 1 req/s and 10k/day, with 429 back-off.
> - **Images:** `next/image` now runs with `unoptimized: true` (required for static export).
> - **Licensing:** only CC0/CC content is displayed, with per-photo and per-observation attribution.
> - **Detail page:** now `/observation/?id=` instead of `/observation/[id]`.
> - **PWA:** there is still no service worker, so there is no offline support.

## Overview
This document records the key technical decisions made during the development of WildSpot MVP. All decisions prioritized simplicity, performance, and rapid deployment.

## Architecture Decisions

### 1. Framework: Next.js 15 with App Router
**Decision**: Use Next.js 15 with the App Router pattern
**Reasoning**:
- Built-in API routes for backend functionality
- Server and client component separation for optimal performance
- Excellent SEO and performance out of the box
- Easy deployment to Vercel
- TypeScript support

**Trade-offs**:
- Steeper learning curve for App Router vs Pages Router
- Some libraries not yet fully compatible with React Server Components

### 2. Map Library: Leaflet + OpenStreetMap
**Decision**: Use Leaflet with OpenStreetMap tiles instead of Mapbox
**Reasoning**:
- **Cost**: OpenStreetMap is completely free with no API key required
- **Performance**: Leaflet is lightweight and battle-tested
- **Flexibility**: Easy to customize and extend
- **Clustering**: Built-in support via leaflet.markercluster

**Alternatives Considered**:
- Mapbox GL JS: Better performance but requires API key and has usage limits
- Google Maps: Expensive for high-traffic apps
- React Map GL: Adds unnecessary abstraction layer

### 3. Data Source: iNaturalist API (Primary)
**Decision**: Use iNaturalist as the primary data source
**Reasoning**:
- **Quality**: High-quality, community-verified observations
- **Coverage**: 150M+ observations worldwide
- **Photos**: Most observations include photos
- **API**: Robust, well-documented REST API
- **No Auth**: Can use without API key for MVP (60 req/min)
- **Rich Data**: Species info, location, verification status, photos

**Not Implemented (Future)**:
- GBIF: For density data without photos
- eBird: For bird-specific data
- Flickr: For supplementary photos

### 4. Caching Strategy: In-Memory Cache
**Decision**: Use simple in-memory caching for MVP
**Reasoning**:
- **Simplicity**: No external dependencies
- **Fast**: Instant cache hits
- **Sufficient for MVP**: Handles single-server deployment
- **Easy to Upgrade**: Can swap to Redis later without code changes

**Production Path**:
- Upstash Redis for serverless caching
- Cache TTLs: 1 hour for observations, 7 days for species info

**Implementation**:
```typescript
lib/cache.ts - MemoryCache class with TTL support
getCachedOrFetch() - Wrapper function for easy usage
```

### 5. State Management: React Hooks + SWR
**Decision**: Use React hooks with SWR for data fetching
**Reasoning**:
- **No Redux needed**: App state is simple enough
- **SWR Benefits**: Automatic caching, revalidation, error handling
- **Performance**: Reduces unnecessary re-renders
- **Developer Experience**: Less boilerplate

**State Organization**:
- Local state: useState for UI state (map center, filters)
- Data fetching: SWR hooks (useObservations, useSearch)
- Custom hooks: useGeolocation, useObservations

### 6. Styling: Tailwind CSS + shadcn/ui
**Decision**: Use Tailwind CSS with shadcn/ui components
**Reasoning**:
- **Rapid Development**: Utility-first CSS for fast prototyping
- **Consistency**: Design system built-in
- **Performance**: Purges unused CSS
- **shadcn/ui**: Copy-paste components (not a dependency)
- **Mobile-First**: Easy responsive design

**Color Palette**:
- Primary: Forest Green (#16a34a) - nature theme
- Category colors: Distinct colors for each wildlife category
- Based on nature-inspired palette from brief

### 7. Component Architecture: Modular & Composable
**Decision**: Small, focused components with clear responsibilities

**Structure**:
```
components/
├── ui/              # Reusable UI primitives (Button, Card, etc.)
├── map/             # Map-specific components
├── observations/    # Observation display components
├── filters/         # Filter components
├── search/          # Search components
└── layout/          # Layout components (BottomSheet)
```

**Benefits**:
- Easy to test and maintain
- Reusable across the app
- Clear separation of concerns

### 8. TypeScript: Strict Mode
**Decision**: Use TypeScript in strict mode throughout
**Reasoning**:
- **Type Safety**: Catch errors at compile time
- **Documentation**: Types serve as inline documentation
- **Refactoring**: Easier to refactor with confidence
- **API Contracts**: Clear interfaces between components and APIs

**Key Types**:
- `Observation`: Core wildlife observation data
- `Species`: Species information
- `SearchParams`: API query parameters
- `iNat*`: iNaturalist API response types

### 9. Image Optimization: Next.js Image Component
**Decision**: Use Next.js Image component for all photos
**Reasoning**:
- **Performance**: Automatic optimization and lazy loading
- **Responsive**: Automatic srcset generation
- **Format**: WebP conversion where supported
- **Caching**: Built-in caching strategy

**Configuration**:
```javascript
next.config.js - Remote patterns for iNaturalist and Flickr
```

### 10. Map Clustering: leaflet.markercluster
**Decision**: Use leaflet.markercluster for marker clustering
**Reasoning**:
- **Performance**: Handles 1000+ markers smoothly
- **UX**: Prevents map clutter
- **Customization**: Custom cluster icons with counts
- **Battle-tested**: Widely used in production

**Cluster Sizes**:
- Small: 2-10 observations (30px)
- Medium: 11-50 observations (40px)
- Large: 51+ observations (50px)

## Performance Decisions

### 1. Dynamic Import for Map
**Decision**: Dynamically import Map component with `ssr: false`
**Reasoning**:
- Leaflet requires browser APIs (window, document)
- Reduces initial bundle size
- Prevents SSR errors

```typescript
const Map = dynamic(() => import('@/components/map/Map'), { ssr: false });
```

### 2. Debounced Search
**Decision**: Debounce search input by 300ms
**Reasoning**:
- Reduces API calls during typing
- Better UX (no flickering results)
- Saves bandwidth and API quota

### 3. Data Fetching Strategy
**Decision**: Fetch on map move with client-side caching
**Reasoning**:
- Real-time data as user explores
- SWR handles deduplication
- Cache prevents redundant requests

**Implementation**:
- Fetch when map moveend event fires
- Round lat/lng to 2 decimals for cache key
- 1-hour cache TTL for observations

## Mobile-First Decisions

### 1. Bottom Sheet UI Pattern
**Decision**: Use draggable bottom sheet instead of sidebar
**Reasoning**:
- **Mobile-Native**: Familiar pattern from mobile apps
- **Space-Efficient**: Maximizes map visibility
- **Touch-Friendly**: Easy to drag with thumb
- **Progressive**: Collapses/expands as needed

**Snap Points**:
- Collapsed: 120px (shows header)
- Half: 50% (browsing mode)
- Expanded: 90% (full list view)

### 2. Touch-Optimized Interactions
**Decision**: Large touch targets (min 44px), swipe gestures
**Reasoning**:
- iOS and Android guidelines recommend 44px minimum
- Easier for users with larger fingers
- Reduces misclicks

### 3. PWA-First Approach
**Decision**: Build as PWA from day one
**Reasoning**:
- Installable on mobile home screen
- Works offline (future enhancement)
- No app store required
- Push notifications possible (future)

## API Design Decisions

### 1. REST API with Query Parameters
**Decision**: Simple REST endpoints with query params
**Reasoning**:
- **Simplicity**: Easy to understand and use
- **Caching**: Query params make good cache keys
- **Debugging**: Easy to test in browser

**Endpoints**:
```
GET /api/observations?lat=X&lng=Y&radius=Z&category=...
GET /api/species/:taxonId
GET /api/search?q=query
```

### 2. API Response Format
**Decision**: Consistent JSON response format
```typescript
{
  observations: Observation[],
  total: number,
  params: { /* echo params for debugging */ }
}
```

**Benefits**:
- Predictable structure
- Easy to extend
- Includes metadata

## Security & Privacy Decisions

### 1. No User Authentication (MVP)
**Decision**: No login required for MVP
**Reasoning**:
- Reduces complexity
- Faster user onboarding
- All data is public anyway (from iNaturalist)

**Future**: Add optional login for:
- Saving favorite locations
- Custom alerts
- Contributing observations

### 2. No Personal Data Collection
**Decision**: Don't collect or store user data
**Reasoning**:
- GDPR compliance
- No database needed
- Faster development
- User trust

**Analytics**: Can add privacy-friendly analytics later (Plausible, Simple Analytics)

## Deployment Decisions

### 1. Vercel for Hosting
**Decision**: Deploy to Vercel
**Reasoning**:
- **Zero-Config**: Works out of the box with Next.js
- **Performance**: Edge network, automatic optimization
- **Free Tier**: Generous for MVP
- **Preview Deployments**: PR previews automatic
- **Analytics**: Built-in Web Vitals

**Alternatives**:
- Netlify: Similar benefits
- Railway: Good for apps with databases
- Self-hosted: More complexity

### 2. Branch Strategy
**Decision**: Use `claude/wildspot-mvp-fgsWJ` for development
**Reasoning**:
- Follows project requirements
- Clear branch naming
- Easy to track in Git

## Future Enhancements (Not in MVP)

### Planned Improvements:
1. **Redis Caching**: Upgrade from in-memory to Upstash Redis
2. **Offline Support**: Service worker for offline browsing
3. **Species Detail Pages**: Rich species information pages
4. **Heatmap View**: Density visualization
5. **Advanced Filters**: Date range, endangered species, etc.
6. **User Accounts**: Save favorites, create alerts
7. **Mobile Apps**: React Native wrapper
8. **Additional Data Sources**: GBIF, eBird integration
9. **Social Features**: Share observations
10. **Contribution**: Submit new observations

## Lessons Learned

### What Went Well:
- TypeScript caught many bugs early
- Leaflet performed better than expected
- iNaturalist API is excellent
- Component architecture scaled well
- Tailwind CSS accelerated development

### What Would Change:
- Could have used Mapbox for better clustering performance
- Might need Redis sooner than expected if traffic grows
- Species detail pages should have been in MVP
- Could benefit from more aggressive caching

## Metrics to Monitor

### Performance:
- Map load time < 2s
- Time to interactive < 3s
- Marker rendering for 500+ observations < 500ms

### API Usage:
- iNaturalist API calls per day
- Cache hit rate
- Average response time

### User Engagement:
- Map interactions (pan, zoom)
- Observations viewed
- Searches performed
- Category filter usage

---

**Document Version**: 1.0
**Last Updated**: 2026-01-01
**Author**: Lead Developer (Claude)

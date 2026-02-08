# WildSpot

Wildlife & Nature Discovery Map - a PWA that aggregates publicly available wildlife and plant observations from iNaturalist and displays them on an interactive map.

## Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Maps**: Leaflet + OpenStreetMap
- **Data**: iNaturalist API
- **Caching**: In-memory (upgradeable to Redis)
- **State**: React Hooks + SWR
- **Deployment**: Vercel-ready

## Project Structure

```
wildspot/
├── app/                    # Next.js App Router pages and API routes
│   ├── api/               # API endpoints
│   ├── observation/       # Observation detail page
│   └── page.tsx           # Main map page
├── components/            # React components
│   ├── ui/               # Reusable UI components
│   ├── map/              # Map components
│   ├── observations/     # Observation display components
│   ├── filters/          # Filter components
│   └── search/           # Search components
├── hooks/                # Custom React hooks
├── lib/                  # Utility functions and API clients
│   ├── sources/         # Data source integrations
│   ├── cache.ts         # Caching layer
│   └── constants.ts     # App constants
├── types/               # TypeScript type definitions
└── public/              # Static assets
```

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Features

- **Category Filters**: Mammals, Birds, Reptiles, Amphibians, Insects, Fish, Plants, Fungi
- **Marker Clustering**: Automatic clustering for 500+ observations
- **Species Search**: Autocomplete with common + scientific names
- **Photo Gallery**: Research-grade community photos
- **PWA**: Installable on mobile/desktop

## iNaturalist API

- Rate limit: 60 requests/minute (unauthenticated)
- Observations cached for 1 hour
- Features: Geographic/taxonomic filtering, species autocomplete

## Performance Targets

- LCP: < 2.5s
- FID: < 100ms
- CLS: < 0.1
- Map: 60fps with 500+ markers

## Conventions

- Use TypeScript strict mode
- Components in PascalCase
- SWR for data fetching
- Leaflet for map interactions

## Environment Variables

Optional in `.env.local`:
- Environment file not required for basic functionality
- iNaturalist API is unauthenticated

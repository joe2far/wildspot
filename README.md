# 🌿 WildSpot - Wildlife & Nature Discovery Map

> Discover wildlife and nature around you. Explore millions of observations on an interactive map.

## Overview

WildSpot is a Progressive Web App that aggregates publicly available wildlife and plant observations from iNaturalist and displays them on an interactive map. Users can explore what wildlife exists in any location, filter by species, and discover nature around them.

## Features

- 🗺️ **Interactive Map** - Explore wildlife observations on an OpenStreetMap-powered interface
- 🦊 **Category Filters** - Filter by mammals, birds, reptiles, plants, fungi, and more
- 🔍 **Species Search** - Search for specific species with autocomplete
- 📸 **Photo Gallery** - View beautiful wildlife photos from community scientists
- ✅ **Verified Data** - Research-grade observations verified by the community
- 📱 **Mobile-First** - Responsive design optimized for mobile devices
- 🌐 **Progressive Web App** - Install on your device for offline access
- 🚀 **Fast Performance** - Marker clustering for smooth performance with 500+ observations

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Maps**: Leaflet + OpenStreetMap
- **Data**: iNaturalist API
- **Caching**: In-memory (upgradeable to Redis)
- **State**: React Hooks + SWR
- **Deployment**: Vercel-ready

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Git

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd wildspot
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file (optional):
```bash
cp .env.example .env.local
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Development

### Project Structure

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

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Data Source

WildSpot uses the [iNaturalist API](https://api.inaturalist.org/v1/) to fetch wildlife observations. iNaturalist is a citizen science platform with over 150 million observations contributed by naturalists worldwide.

### API Features Used:
- **Observations Search**: Geographic and taxonomic filtering
- **Species Information**: Detailed species data and photos
- **Autocomplete**: Species name search

### Rate Limits:
- Unauthenticated: 60 requests per minute
- Responses are cached to minimize API calls

## Key Features Explained

### Marker Clustering
When there are many observations in view, markers are automatically clustered for better performance and visual clarity. Cluster sizes:
- Small (2-10): 30px
- Medium (11-50): 40px
- Large (51+): 50px

### Category Filters
Filter observations by major taxonomic groups:
- 🦊 Mammals
- 🦅 Birds
- 🦎 Reptiles
- 🐸 Amphibians
- 🦋 Insects
- 🐟 Fish
- 🌿 Plants
- 🍄 Fungi

### Search
Autocomplete search powered by iNaturalist's taxa database. Searches by both common and scientific names.

### Caching
Observations are cached for 1 hour to improve performance and reduce API calls. The cache is automatically invalidated when filters change.

## Performance

- **Target Metrics**:
  - Largest Contentful Paint (LCP): < 2.5s
  - First Input Delay (FID): < 100ms
  - Cumulative Layout Shift (CLS): < 0.1
  - Map interactivity: 60fps with 500+ markers

## Progressive Web App

WildSpot can be installed as a PWA on mobile and desktop devices:

1. Open the app in a supported browser
2. Look for the "Install" prompt or menu option
3. Follow the installation instructions

### PWA Features:
- Add to home screen
- Standalone app experience
- Offline-ready (cached assets)

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import the repository in Vercel
3. Deploy with default settings

### Other Platforms

The app can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- AWS Amplify
- Self-hosted

## Future Enhancements

- [ ] Redis caching for production scale
- [ ] Offline support with service workers
- [ ] Species detail pages with Wikipedia integration
- [ ] Heatmap visualization
- [ ] Advanced filters (date range, conservation status)
- [ ] User accounts and saved locations
- [ ] Push notifications for new observations
- [ ] Integration with GBIF and eBird
- [ ] Social sharing features
- [ ] Contribution workflow

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Acknowledgments

- **iNaturalist** - For providing the excellent API and community data
- **OpenStreetMap** - For free map tiles
- **Leaflet** - For the mapping library
- **shadcn/ui** - For beautiful UI components
- All the citizen scientists who contribute observations to iNaturalist

## Support

For questions or issues, please open a GitHub issue or contact the maintainers.

---

Built with ❤️ for nature lovers and wildlife enthusiasts.

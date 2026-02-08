# Goli-Map - Dhaka Crowdsourced Mapping Application

A high-performance, offline-first Progressive Web App (PWA) for crowdsourced mapping in Dhaka, Bangladesh. Built with Next.js 15, TypeScript, Tailwind CSS, and Supabase with PostGIS.

## Features

- 🗺️ **Interactive Mapping**: Leaflet-based map with OpenStreetMap tiles
- 📍 **Crowdsourced Reporting**: Users can report narrow lanes, electrical hazards, water clogging, and verified shops
- 🔒 **Offline-First PWA**: Works seamlessly even with poor connectivity
- 📱 **Mobile-Optimized**: Responsive design that works great on all devices
- 🎯 **GPS Location**: Automatically centers on user's current location
- ⚡ **Server-Side Rendering**: Fast initial page loads with Next.js 15 App Router
- 🗄️ **PostGIS Integration**: Efficient geospatial queries with Supabase

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS
- **Map**: Leaflet via react-leaflet
- **Icons**: lucide-react
- **Backend**: Supabase with PostGIS extension
- **PWA**: Service Worker with offline support

## Prerequisites

- Node.js 18+ 
- A Supabase account and project
- npm or yarn package manager

## Getting Started

### 1. Clone the repository

\`\`\`bash
cd Goli-map
\`\`\`

### 2. Install dependencies

\`\`\`bash
npm install
\`\`\`

### 3. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor in your Supabase dashboard
3. Run the SQL script from `supabase-schema.sql` to create the reports table
4. (Optional) Run `supabase-nearby-function.sql` for advanced geospatial queries

### 4. Configure environment variables

Create a `.env.local` file in the root directory:

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
\`\`\`

You can find these values in your Supabase project settings under API.

### 5. Run the development server

\`\`\`bash
npm run dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Build for production

\`\`\`bash
npm run build
npm start
\`\`\`

## Project Structure

\`\`\`
Goli-map/
├── src/
│   ├── app/
│   │   ├── actions.ts          # Server actions for data operations
│   │   ├── globals.css         # Global styles
│   │   ├── layout.tsx          # Root layout with metadata
│   │   ├── manifest.ts         # PWA manifest configuration
│   │   └── page.tsx            # Home page with map
│   ├── components/
│   │   ├── MapComponent.tsx    # Main Leaflet map component
│   │   └── ServiceWorkerRegistrar.tsx  # SW registration
│   └── lib/
│       ├── database.types.ts   # TypeScript types for Supabase
│       └── supabase.ts         # Supabase client setup
├── public/
│   ├── sw.js                   # Service worker for offline support
│   └── offline.html            # Offline fallback page
├── supabase-schema.sql         # Database schema with PostGIS
├── supabase-nearby-function.sql # Optional nearby reports function
└── package.json
\`\`\`

## Key Features Explained

### SSR-Safe Map Component

The map component uses Next.js dynamic imports with `{ ssr: false }` to prevent "window is not defined" errors during server-side rendering:

\`\`\`typescript
const MapComponent = dynamic(() => import('@/components/MapComponent'), {
  ssr: false,
  loading: () => <div>Loading Map...</div>,
});
\`\`\`

### PostGIS Integration

Reports are stored with geospatial data in PostGIS format:

\`\`\`sql
location GEOGRAPHY(POINT, 4326)
\`\`\`

Coordinates are converted to `POINT(longitude latitude)` format when saving.

### Offline-First PWA

The service worker caches static assets and API responses, allowing the app to work offline. Users can view previously loaded reports even without internet connectivity.

### Report Types

- **Narrow Lane**: Report difficult-to-navigate narrow streets
- **Electrical Hazard**: Report exposed wires or electrical dangers
- **Water Clogging**: Report areas with water accumulation
- **Verified Shop**: Mark legitimate businesses

## Usage

1. **View Reports**: The map loads with all existing reports shown as colored markers
2. **Add Report**: Click "Add Report" button, then click anywhere on the map
3. **Fill Form**: Enter title, description, and select report type
4. **Submit**: The report is saved to Supabase and appears immediately

## Customization

### Change Default Location

Edit the default coordinates in [MapComponent.tsx](src/components/MapComponent.tsx):

\`\`\`typescript
const [userLocation, setUserLocation] = useState<LatLngExpression>([23.8103, 90.4125]); // Dhaka
\`\`\`

### Add More Report Types

1. Update the type in [database.types.ts](src/lib/database.types.ts)
2. Add the new type to the SQL schema
3. Update `reportTypeLabels` in [MapComponent.tsx](src/components/MapComponent.tsx)

### Customize Map Tiles

Change the tile provider in [MapComponent.tsx](src/components/MapComponent.tsx):

\`\`\`typescript
<TileLayer
  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
/>
\`\`\`

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import the project to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Other Platforms

The app can be deployed to any platform that supports Next.js 15:
- Netlify
- Railway
- Digital Ocean
- AWS Amplify

## Performance Considerations

- Uses server-side rendering for initial page load
- Implements service worker caching for offline access
- PostGIS indexes for fast geospatial queries
- Dynamic imports to reduce initial bundle size

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - feel free to use this project for your own purposes.

## Support

For issues or questions, please open an issue on GitHub.

---

Built with ❤️ for Dhaka
\`\`\`

# Goli-Map - How It Works

## Application Flow

### 1. Initial Load
\`\`\`
User visits http://localhost:3000
         ↓
Next.js Server (page.tsx)
         ↓
Server Action: getReports()
         ↓
Supabase Query: SELECT * FROM reports
         ↓
Returns all reports with coordinates
         ↓
Page renders with MapComponent (client-side only)
         ↓
Map centers on user's GPS location (or Dhaka default)
         ↓
All reports displayed as colored markers
\`\`\`

### 2. Adding a Report
\`\`\`
User clicks "Add Report" button
         ↓
isAddingReport = true
         ↓
User clicks anywhere on map
         ↓
Map captures coordinates (lat, lng)
         ↓
Modal opens with form
         ↓
User fills: Title, Description, Type
         ↓
User clicks "Submit Report"
         ↓
handleModalSubmit() called
         ↓
Server Action: addReport()
         ↓
Convert to PostGIS: POINT(lng lat)
         ↓
Insert into Supabase reports table
         ↓
revalidatePath('/') - refresh data
         ↓
New marker appears on map immediately
\`\`\`

### 3. Offline Mode
\`\`\`
User loses internet connection
         ↓
Service Worker intercepts requests
         ↓
Serves cached version of app
         ↓
User can still view previously loaded reports
         ↓
New reports queued (if background sync enabled)
         ↓
Connection restored
         ↓
Queued reports sync automatically
\`\`\`

## Component Hierarchy

\`\`\`
app/layout.tsx
  ├── ServiceWorkerRegistrar (registers SW)
  └── app/page.tsx
       └── MapComponent (dynamic, no SSR)
            ├── MapContainer (react-leaflet)
            │    ├── TileLayer (OpenStreetMap)
            │    ├── MapClickHandler (captures clicks)
            │    └── Marker (for each report)
            │         └── Popup (report details)
            ├── AddReportButton
            └── ReportModal
                 └── Form (title, description, type)
\`\`\`

## Data Flow

### Reading Reports
\`\`\`
Supabase Database
  └── reports table (PostGIS)
       ├── id: UUID
       ├── title: "Narrow lane near market"
       ├── description: "Difficult for vehicles"
       ├── type: "narrow_lane"
       ├── location: POINT(90.4125 23.8103)
       ├── latitude: 23.8103
       └── longitude: 90.4125
              ↓
Server Action: getReports()
              ↓
Returned as Report[] array
              ↓
Passed as props to MapComponent
              ↓
Rendered as Markers on map
\`\`\`

### Writing Reports
\`\`\`
User Input
  └── {title, description, type, lat, lng}
       ↓
onAddReport() prop function
       ↓
Server Action: addReport()
       ↓
Convert coordinates: POINT(lng lat)
       ↓
Supabase Insert:
       INSERT INTO reports (
         title, description, type,
         location, latitude, longitude
       )
       ↓
revalidatePath('/') - triggers re-fetch
       ↓
New data appears on map
\`\`\`

## PostGIS Integration

### Why PostGIS?
- Efficient geospatial queries
- Find nearby reports quickly
- Spatial indexing for performance
- Industry-standard format

### Coordinate Format
\`\`\`
User clicks map at: [23.8103, 90.4125]
                          ↓
Leaflet returns: {lat: 23.8103, lng: 90.4125}
                          ↓
Convert to PostGIS: POINT(90.4125 23.8103)
                          ↓
Store in database as GEOGRAPHY(POINT, 4326)
                          ↓
Also store as separate latitude/longitude columns
(for easy access without PostGIS queries)
\`\`\`

### Spatial Query Example (Optional)
\`\`\`sql
-- Find all reports within 5km of a point
SELECT *
FROM reports
WHERE ST_DWithin(
  location::geography,
  ST_SetSRID(ST_MakePoint(90.4125, 23.8103), 4326)::geography,
  5000  -- meters
)
ORDER BY ST_Distance(...) ASC;
\`\`\`

## PWA Lifecycle

### Installation
\`\`\`
User visits site first time
         ↓
ServiceWorkerRegistrar component loads
         ↓
navigator.serviceWorker.register('/sw.js')
         ↓
Service Worker installs
         ↓
Caches static assets (HTML, CSS, JS)
         ↓
Service Worker activated
         ↓
Now controls all network requests
\`\`\`

### Caching Strategy
\`\`\`
User requests resource
         ↓
Service Worker intercepts
         ↓
Check cache first (Cache-First)
         ↓
If found: Return cached version
         ↓
If not found: Fetch from network
         ↓
Cache the response
         ↓
Return to user
\`\`\`

## Security Model

### Current Implementation
\`\`\`
Row Level Security (RLS) enabled on reports table

Policy: "Reports are viewable by everyone"
  - Type: SELECT
  - Condition: true
  - Result: Anyone can read all reports

Policy: "Anyone can insert reports"
  - Type: INSERT
  - Condition: true
  - Result: Anonymous reporting enabled
\`\`\`

### Future Enhancement (with Auth)
\`\`\`sql
-- Only authenticated users can insert
CREATE POLICY "Authenticated users can insert"
  ON reports FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Users can update their own reports
CREATE POLICY "Users can update own reports"
  ON reports FOR UPDATE
  USING (auth.uid() = user_id);
\`\`\`

## Report Types & Icons

\`\`\`
Type              | Color  | Icon          | Use Case
------------------|--------|---------------|---------------------------
narrow_lane       | Red    | MapPin        | Tight streets, alleys
electrical_hazard | Orange | AlertTriangle | Exposed wires, dangers
water_clogging    | Blue   | Droplets      | Flooding, drainage issues
verified_shop     | Green  | Store         | Legitimate businesses
\`\`\`

## State Management

### MapComponent State
\`\`\`typescript
const [userLocation, setUserLocation] = useState([23.8103, 90.4125])
// User's GPS coordinates or default Dhaka

const [isAddingReport, setIsAddingReport] = useState(false)
// True when user clicks "Add Report" button

const [modalOpen, setModalOpen] = useState(false)
// Controls visibility of report form modal

const [selectedCoordinates, setSelectedCoordinates] = useState(null)
// Stores lat/lng where user clicked on map

const [isLoading, setIsLoading] = useState(false)
// Shows spinner while submitting report
\`\`\`

## API Endpoints (Server Actions)

### getReports()
\`\`\`typescript
// File: src/app/actions.ts
'use server'

Input: None
Process: Query Supabase reports table
Output: Report[] array
Error: Returns [] on failure
\`\`\`

### addReport()
\`\`\`typescript
// File: src/app/actions.ts
'use server'

Input: {
  title: string
  description: string
  type: ReportType
  latitude: number
  longitude: number
}

Process:
  1. Validate inputs
  2. Create PostGIS POINT
  3. Insert to Supabase
  4. Revalidate path

Output: {success: boolean, error?: string}
\`\`\`

## Environment Variables

\`\`\`
NEXT_PUBLIC_SUPABASE_URL
  - Your Supabase project URL
  - Format: https://xxxxx.supabase.co
  - Public (included in client bundle)

NEXT_PUBLIC_SUPABASE_ANON_KEY
  - Anonymous/public API key
  - Long JWT token
  - Public (included in client bundle)
  - Safe to expose (RLS protects data)
\`\`\`

## Build & Deploy Process

### Development
\`\`\`bash
npm run dev
  ↓
Next.js dev server starts
  ↓
Fast refresh enabled
  ↓
Visit http://localhost:3000
\`\`\`

### Production
\`\`\`bash
npm run build
  ↓
Next.js optimizes code
  ↓
Static pages generated
  ↓
Server components pre-rendered
  ↓
Output to .next/ folder
  ↓
npm start
  ↓
Production server starts
\`\`\`

### Deployment to Vercel
\`\`\`
Push to GitHub
  ↓
Connect to Vercel
  ↓
Add environment variables
  ↓
Automatic deployment
  ↓
CD/CD pipeline active
  ↓
Every push = new deployment
\`\`\`

## Performance Optimizations

1. **Server-Side Rendering**
   - Initial reports fetched on server
   - Faster first paint
   - Better SEO

2. **Dynamic Imports**
   - Map loaded only on client
   - Reduces initial bundle
   - \`{ ssr: false }\` prevents errors

3. **Service Worker**
   - Aggressive caching
   - Offline support
   - Instant subsequent loads

4. **PostGIS Indexes**
   - GIST index on location
   - Fast spatial queries
   - Efficient within-radius searches

5. **Revalidation**
   - \`revalidatePath('/')\` updates data
   - No need for client-side refresh
   - Server-side cache invalidation

## Mobile Considerations

### GPS Detection
\`\`\`javascript
navigator.geolocation.getCurrentPosition(
  (position) => {
    // Success: Use actual coordinates
    setUserLocation([
      position.coords.latitude,
      position.coords.longitude
    ])
  },
  (error) => {
    // Error: Use default Dhaka coordinates
    console.error(error)
  }
)
\`\`\`

### Touch-Friendly UI
- Large tap targets (buttons, markers)
- Modal for easy typing
- Zoom controls accessible
- Responsive design with Tailwind

### Network Handling
- Offline-first architecture
- Service worker caching
- Graceful degradation
- Error messages for failed saves

---

This guide explains the complete technical flow of the Goli-Map application!

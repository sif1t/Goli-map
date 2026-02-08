# Goli-Map Setup Guide

Follow these steps to get your Goli-Map application up and running.

## Step 1: Install Dependencies

Open a terminal in the project directory and run:

\`\`\`bash
npm install
\`\`\`

This will install all required packages including:
- Next.js 15
- React 19
- Supabase client
- Leaflet and react-leaflet
- Tailwind CSS
- TypeScript
- lucide-react icons

## Step 2: Set Up Supabase

### 2.1 Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign up/sign in
2. Click "New Project"
3. Choose your organization
4. Enter project details:
   - Name: goli-map (or any name you prefer)
   - Database Password: (create a strong password)
   - Region: Choose the closest to Dhaka (Singapore recommended)
5. Wait for the project to be created (takes ~2 minutes)

### 2.2 Enable PostGIS Extension

1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Copy and paste the contents of `supabase-schema.sql` from your project
4. Click "Run" to execute the SQL
5. You should see a success message

This will:
- Enable the PostGIS extension for geospatial data
- Create the `reports` table
- Add necessary indexes
- Set up Row Level Security policies

### 2.3 (Optional) Add Nearby Reports Function

1. Still in the SQL Editor, create another new query
2. Copy and paste the contents of `supabase-nearby-function.sql`
3. Click "Run" to execute

This adds a function to query reports within a certain radius efficiently.

### 2.4 Get Your API Keys

1. In your Supabase dashboard, click on the **Settings** icon (⚙️) in the sidebar
2. Go to **API** section
3. You'll see:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **Project API keys** → **anon public**: `eyJhbGc...` (long string)
4. Copy both of these values

## Step 3: Configure Environment Variables

1. Open the `.env.local` file in your project root
2. Replace the placeholder values with your actual Supabase credentials:

\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...your_actual_key_here
\`\`\`

**Important**: Keep your `.env.local` file secure and never commit it to Git (it's already in .gitignore).

## Step 4: Add PWA Icons (Optional but Recommended)

The PWA requires icons for the home screen and splash screen:

1. Create or find a square logo/icon for your app (PNG format)
2. Use an online tool to generate different sizes:
   - [RealFaviconGenerator](https://realfavicongenerator.net/)
   - [PWA Builder](https://www.pwabuilder.com/imageGenerator)
3. Generate these sizes:
   - `icon-192x192.png` (192x192 pixels)
   - `icon-512x512.png` (512x512 pixels)
   - `favicon.ico` (for browser tab)
4. Place all icons in the `public/` folder

For now, you can skip this step and the app will still work (icons will just be missing).

## Step 5: Run the Development Server

Start the development server:

\`\`\`bash
npm run dev
\`\`\`

You should see:

\`\`\`
▲ Next.js 15.x.x
- Local:        http://localhost:3000
- Ready in Xms
\`\`\`

## Step 6: Open the Application

1. Open your browser and go to [http://localhost:3000](http://localhost:3000)
2. The map should load and center on Dhaka (or your current location if you grant permission)
3. Try clicking "Add Report" to test the functionality

## Step 7: Test the Application

### Test Adding a Report

1. Click the "Add Report" button (blue button in top-right)
2. Click anywhere on the map
3. Fill in the form:
   - Title: "Test Report"
   - Description: "This is a test"
   - Type: Select any type
4. Click "Submit Report"
5. The marker should appear on the map immediately

### Test Offline Functionality

1. In Chrome DevTools, go to **Network** tab
2. Change throttling from "No throttling" to "Offline"
3. Try refreshing the page
4. You should see the offline page
5. Switch back to "No throttling" and refresh

## Step 8: Build for Production

When you're ready to deploy:

\`\`\`bash
npm run build
npm start
\`\`\`

This creates an optimized production build.

## Troubleshooting

### "window is not defined" Error

This means the map component is being rendered on the server. The dynamic import with `ssr: false` should prevent this, but if you see this error, check that you're importing MapComponent correctly in `page.tsx`.

### Map Doesn't Load

1. Check browser console for errors
2. Verify Supabase credentials in `.env.local`
3. Make sure you ran `npm install`
4. Try clearing browser cache and restarting dev server

### Reports Not Saving

1. Check that the `reports` table exists in Supabase
2. Verify your Supabase credentials
3. Check the browser console and terminal for error messages
4. Make sure the SQL schema was executed successfully

### Geolocation Not Working

1. Browser needs to be on HTTPS (or localhost)
2. User must grant location permission
3. If permission is denied, the map defaults to Dhaka coordinates

## Next Steps

### Customize the Application

- Change default map center in [MapComponent.tsx](src/components/MapComponent.tsx#L102)
- Add more report types in [database.types.ts](src/lib/database.types.ts)
- Customize colors and styling in [globals.css](src/app/globals.css)
- Change the app name in [manifest.ts](src/app/manifest.ts)

### Deploy to Production

1. Push your code to GitHub
2. Create a Vercel account at [vercel.com](https://vercel.com)
3. Import your GitHub repository
4. Add environment variables in Vercel dashboard
5. Deploy!

### Add More Features

Ideas for enhancements:
- User authentication
- Report voting system
- Image uploads for reports
- Filter reports by type
- Search functionality
- Report categories
- Admin dashboard

## Getting Help

If you run into issues:

1. Check the browser console for errors (F12 → Console)
2. Check the terminal where the dev server is running
3. Review the Supabase logs in your dashboard
4. Read the main [README.md](README.md) for architecture details

## Database Schema Reference

Your `reports` table has these columns:
- `id` (UUID) - Unique identifier
- `created_at` (Timestamp) - When the report was created
- `title` (Text) - Report title
- `description` (Text) - Detailed description
- `type` (Text) - Report type (narrow_lane, electrical_hazard, etc.)
- `location` (Geography) - PostGIS point with coordinates
- `latitude` (Number) - Latitude coordinate
- `longitude` (Number) - Longitude coordinate
- `user_id` (UUID, nullable) - For future user tracking

---

Happy mapping! 🗺️

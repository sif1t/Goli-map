# Supabase Setup Guide

## Current Issue

The application cannot connect to Supabase because the credentials in `.env.local` are incorrect:

```
NEXT_PUBLIC_SUPABASE_URL=https://sazsjaxxbfgbdptnczh.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_DH2NRs8Y3XpxvRrnAOcOMw_ul7A6lgv
```

**Problem**: The domain `sazsjaxxbfgbdptnczh.supabase.co` cannot be resolved (DNS error). The anon key format is also incorrect.

## How to Fix

### Option 1: Create a New Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign in or create a free account
3. Click "New Project"
4. Fill in the project details:
   - **Name**: Goli-Map
   - **Database Password**: Choose a strong password (save it!)
   - **Region**: Choose closest to Dhaka (e.g., Singapore, Mumbai)
5. Wait for the project to be created (~2 minutes)

### Option 2: Use Existing Project

If you already have a Supabase project:

1. Go to your Supabase dashboard
2. Select your project
3. Go to **Settings** → **API**

## Get Your Credentials

From the **Settings** → **API** page:

1. **Project URL**: Copy the URL under "Project URL" section
   - Should look like: `https://xxxxxxxxxxxxx.supabase.co`
   
2. **Anon/Public Key**: Copy the `anon` `public` key under "Project API keys"
   - Should start with `eyJ...` (it's a JWT token)
   - This is a long string, make sure you copy it completely

## Update Your .env.local File

Replace the contents of `.env.local` with your actual credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-actual-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlvdXJwcm9qZWN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE2ODk2MTExMTAsImV4cCI6MjAwNTE4NzExMH0.your-actual-signature
```

## Create the Database Schema

After updating your credentials, you need to create the database table:

1. In Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy the contents of `supabase-schema.sql` from this project
4. Paste into the SQL Editor
5. Click **Run** or press `Ctrl+Enter`

This will:
- Enable the PostGIS extension (for geographic data)
- Create the `reports` table with proper columns
- Set up spatial indexing for fast location queries
- Configure Row Level Security (RLS) policies

## Verify the Setup

1. After updating `.env.local`, **restart the dev server**:
   ```bash
   # Stop the current server (Ctrl+C in terminal)
   npm run dev
   ```

2. Check the console - you should no longer see DNS errors

3. Try adding a report on the map:
   - Click anywhere on the map
   - Fill out the form
   - Submit

4. Verify in Supabase:
   - Go to **Table Editor** → **reports**
   - You should see your new report entry

## Troubleshooting

### Still getting "ENOTFOUND" error?
- Make sure you copied the full URL including `https://`
- Verify the URL works by opening it in a browser (you should see a Supabase page)
- Clear your browser cache and restart dev server

### "Invalid API key" error?
- Make sure you copied the **anon/public** key, not the service_role key
- The key should start with `eyJ` and be very long (~250+ characters)
- No spaces or line breaks in the key

### Table doesn't exist?
- Run the SQL schema from `supabase-schema.sql` in SQL Editor
- Make sure PostGIS extension is enabled
- Check the **Table Editor** to confirm `reports` table exists

### RLS (Row Level Security) errors?
- The schema includes permissive policies for public read/insert
- For production, you'll want to add authentication and restrict these
- For development, the current policies allow testing without auth

## Next Steps

Once Supabase is connected:

1. ✅ Test GPS location detection
2. ✅ Add test reports
3. ✅ Verify reports appear as markers
4. ✅ Test offline mode (disconnect network, should still load cached data)
5. ✅ Test PWA installation (should see "Install" prompt in browser)

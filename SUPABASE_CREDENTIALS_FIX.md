⚠️ **IMPORTANT: Your Supabase credentials need to be updated!**

Your current `.env.local` file has an incorrect anon key format.

## Current (INCORRECT):
```
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_DH2NRs8Y3XpxvRrnAOcOMw_ul7A6lgv
```

## What you need:

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project: `sazsjaxxbfgbdptnczh`
3. Click on ⚙️ **Settings** → **API**
4. Find the **Project API keys** section
5. Copy the **anon** / **public** key (it's a JWT token that starts with `eyJ...`)

The correct format should look like:
```
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNhemJqYXNjZmdiZGB0bmVqaCIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNjIzMzQ1Njc4LCJleHAiOjE5Mzg5MjE2Nzh9.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

(This is much longer, around 200+ characters)

## Also verify:

1. Your Supabase project URL is correct: `https://sazsjaxxbfgbdptnczh.supabase.co`
2. You've run the SQL schema from `supabase-schema.sql` to create the `reports` table

## After updating:

1. Save the `.env.local` file
2. Restart the dev server: `npm run dev`
3. The app should connect successfully!

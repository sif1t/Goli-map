-- Run this SQL in your Supabase SQL Editor to set up the database

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create the reports table
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('narrow_lane', 'electrical_hazard', 'water_clogging', 'verified_shop')),
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  user_id UUID
);

-- Create an index on the location column for better performance
CREATE INDEX IF NOT EXISTS reports_location_idx ON reports USING GIST(location);

-- Create an index on created_at for sorting
CREATE INDEX IF NOT EXISTS reports_created_at_idx ON reports(created_at DESC);

-- Enable Row Level Security (optional but recommended)
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read reports
CREATE POLICY "Reports are viewable by everyone"
  ON reports FOR SELECT
  USING (true);

-- Allow anyone to insert reports (you can restrict this later)
CREATE POLICY "Anyone can insert reports"
  ON reports FOR INSERT
  WITH CHECK (true);

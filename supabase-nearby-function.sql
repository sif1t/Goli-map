-- Optional: Create a function to get nearby reports using PostGIS
-- Run this in your Supabase SQL Editor after creating the reports table

CREATE OR REPLACE FUNCTION get_nearby_reports(
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  radius_meters INTEGER DEFAULT 5000
)
RETURNS TABLE (
  id UUID,
  created_at TIMESTAMPTZ,
  title TEXT,
  description TEXT,
  type TEXT,
  location TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  user_id UUID,
  distance DOUBLE PRECISION
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.id,
    r.created_at,
    r.title,
    r.description,
    r.type,
    ST_AsText(r.location::geometry) as location,
    r.latitude,
    r.longitude,
    r.user_id,
    ST_Distance(
      r.location::geography,
      ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography
    ) as distance
  FROM reports r
  WHERE ST_DWithin(
    r.location::geography,
    ST_SetSRID(ST_MakePoint(user_lng, user_lat), 4326)::geography,
    radius_meters
  )
  ORDER BY distance ASC;
END;
$$ LANGUAGE plpgsql;

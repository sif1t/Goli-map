-- Fix Email Confirmation Issue
-- Run this in Supabase SQL Editor to confirm all unconfirmed users

-- Option 1: Confirm ALL unconfirmed users (for development/testing)
UPDATE auth.users 
SET email_confirmed_at = NOW(),
    confirmation_token = NULL
WHERE email_confirmed_at IS NULL;

-- Option 2: Confirm only specific user (replace with your email)
-- UPDATE auth.users 
-- SET email_confirmed_at = NOW(),
--     confirmation_token = NULL
-- WHERE email = 'arifeen.sifat@gmail.com';

-- Option 3: Confirm users created in last 24 hours
-- UPDATE auth.users 
-- SET email_confirmed_at = NOW(),
--     confirmation_token = NULL
-- WHERE email_confirmed_at IS NULL 
--   AND created_at > NOW() - INTERVAL '24 hours';

-- Verify the changes
SELECT 
    email, 
    email_confirmed_at,
    created_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

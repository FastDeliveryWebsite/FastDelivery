-- ==============================================================================
-- FAST DELIVERY BILARIYAGANJ - MOBILE-ONLY USERS TABLE SCHEMA & PERMISSIONS
-- Run this in your Supabase Dashboard -> SQL Editor
-- ==============================================================================

-- 1. Create Users Table (Mobile Number Only - No Registration / Email / Password)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. If migrating from an older schema, remove unused registration columns & keep phone unique
ALTER TABLE public.users DROP COLUMN IF EXISTS name;
ALTER TABLE public.users DROP COLUMN IF EXISTS email;
ALTER TABLE public.users DROP COLUMN IF EXISTS password_hash;
ALTER TABLE public.users DROP COLUMN IF EXISTS role;
ALTER TABLE public.users DROP COLUMN IF EXISTS address;
ALTER TABLE public.users DROP COLUMN IF EXISTS pincode;

ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone TEXT;

-- Ensure phone is unique & indexed for fast mobile-number lookups
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique ON public.users(phone);

-- 3. Grant Permissions to service_role, anon, authenticated, postgres
GRANT ALL ON TABLE public.users TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;

-- 4. Disable Row Level Security (RLS)
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

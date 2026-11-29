-- ==============================================================================
-- TANYARA MIGRATION: EXPLICIT DATA API & ROLE PERMISSIONS
-- Ensures service_role, authenticated, and anon have schema & table privileges
-- on newer Supabase projects where default grants are restricted.
-- Row-Level Security (RLS) continues to enforce strict tenant isolation.
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Backend admin client (service_role)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;

-- Authenticated dashboard users (protected by RLS)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Public guest chat visitors (protected by RLS)
GRANT SELECT ON public.chatbots, public.organizations TO anon;
GRANT SELECT, INSERT ON public.conversations, public.messages TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

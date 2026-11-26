-- Sidebar section access and suspend state for admin accounts.

CREATE TABLE IF NOT EXISTS public.admin_sidebar_access (
    user_id uuid NOT NULL,
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    full_access boolean NOT NULL DEFAULT false,
    permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT admin_sidebar_access_pkey PRIMARY KEY (user_id),
    CONSTRAINT admin_sidebar_access_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_admin_sidebar_access_status ON public.admin_sidebar_access(status);

COMMENT ON TABLE public.admin_sidebar_access IS 'Which admin sidebar sections an admin user can open, and whether their role is suspended.';

ALTER TABLE public.admin_sidebar_access ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read admin sidebar access" ON public.admin_sidebar_access;
CREATE POLICY "Public read admin sidebar access" ON public.admin_sidebar_access FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public manage admin sidebar access" ON public.admin_sidebar_access;
CREATE POLICY "Public manage admin sidebar access" ON public.admin_sidebar_access FOR ALL USING (true) WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_sidebar_access TO anon, authenticated, service_role;

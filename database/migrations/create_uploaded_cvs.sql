-- Original CV files a seeker uploads to keep, without analysis.

CREATE TABLE IF NOT EXISTS public.uploaded_cvs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id text NOT NULL,
    name text NOT NULL,
    file_name text NOT NULL,
    storage_path text NOT NULL,
    mime_type text,
    file_size bigint,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_uploaded_cvs_user_id
    ON public.uploaded_cvs(user_id);

ALTER TABLE public.uploaded_cvs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all operations on uploaded_cvs" ON public.uploaded_cvs;
CREATE POLICY "Allow all operations on uploaded_cvs"
    ON public.uploaded_cvs FOR ALL USING (true);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'seeker-uploaded-cvs',
    'seeker-uploaded-cvs',
    false,
    10485760,
    ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
    ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Read seeker uploaded cvs" ON storage.objects;
CREATE POLICY "Read seeker uploaded cvs"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'seeker-uploaded-cvs');

DROP POLICY IF EXISTS "Upload seeker uploaded cvs" ON storage.objects;
CREATE POLICY "Upload seeker uploaded cvs"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'seeker-uploaded-cvs');

DROP POLICY IF EXISTS "Delete seeker uploaded cvs" ON storage.objects;
CREATE POLICY "Delete seeker uploaded cvs"
    ON storage.objects FOR DELETE
    USING (bucket_id = 'seeker-uploaded-cvs');

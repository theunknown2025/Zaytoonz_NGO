-- PDF the seeker uploaded in CV Maker and attached to an opportunity application.

ALTER TABLE public.opportunity_applications
  ADD COLUMN IF NOT EXISTS uploaded_cv_id uuid REFERENCES public.uploaded_cvs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS uploaded_cv_name text;

CREATE INDEX IF NOT EXISTS idx_opportunity_applications_uploaded_cv_id
  ON public.opportunity_applications(uploaded_cv_id);

COMMENT ON COLUMN public.opportunity_applications.uploaded_cv_id IS 'Original PDF the seeker uploaded and attached to this application';
COMMENT ON COLUMN public.opportunity_applications.uploaded_cv_name IS 'Display name of the uploaded PDF CV at the time it was attached';

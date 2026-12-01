-- Let each NGO choose whether contact details appear on the public profile.
-- Existing profiles keep the current behavior (contact is shown) until they turn it off.

ALTER TABLE public.ngo_profile
ADD COLUMN IF NOT EXISTS show_contact_info BOOLEAN NOT NULL DEFAULT TRUE;

COMMENT ON COLUMN public.ngo_profile.show_contact_info IS
  'When true, the organization email and legal representative contact details are shown on the public profile.';

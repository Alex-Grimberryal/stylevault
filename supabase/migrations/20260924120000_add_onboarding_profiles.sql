ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS personality_profile JSONB NOT NULL DEFAULT '{}'::jsonb;

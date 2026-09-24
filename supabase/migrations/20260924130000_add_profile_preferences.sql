ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS pronouns TEXT,
  ADD COLUMN IF NOT EXISTS recovery_email TEXT;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_pronouns_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_pronouns_check
  CHECK (pronouns IS NULL OR pronouns IN ('el', 'ella', 'elle', 'ellx', 'otro'));

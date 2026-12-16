CREATE TABLE public.player_desktop_install_pins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL,
  pin_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  download_started_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.player_desktop_install_pins TO service_role;
ALTER TABLE public.player_desktop_install_pins ENABLE ROW LEVEL SECURITY;
CREATE INDEX player_desktop_install_pins_user_idx ON public.player_desktop_install_pins (user_id, platform);

CREATE OR REPLACE FUNCTION public.player_desktop_install_pins_validate()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.platform NOT IN ('windows', 'mac') THEN RAISE EXCEPTION 'Unknown platform'; END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER player_desktop_install_pins_validate BEFORE INSERT OR UPDATE ON public.player_desktop_install_pins
  FOR EACH ROW EXECUTE FUNCTION public.player_desktop_install_pins_validate();
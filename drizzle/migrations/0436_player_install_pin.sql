ALTER TABLE public.app_transfers
  ADD COLUMN IF NOT EXISTS pin_hash text,
  ADD COLUMN IF NOT EXISTS pin_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS pin_attempts integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.verify_app_transfer_pin(_transfer_id uuid, _pin_hash text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE r record;
BEGIN
  SELECT pin_hash, pin_verified_at, pin_attempts INTO r FROM public.app_transfers WHERE id = _transfer_id FOR UPDATE;
  IF NOT FOUND OR r.pin_hash IS NULL THEN RETURN 'none'; END IF;
  IF r.pin_verified_at IS NOT NULL THEN RETURN 'ok'; END IF;
  IF r.pin_attempts >= 5 THEN RETURN 'locked'; END IF;
  IF _pin_hash IS NOT NULL AND r.pin_hash = _pin_hash THEN
    UPDATE public.app_transfers SET pin_verified_at = now() WHERE id = _transfer_id;
    RETURN 'ok';
  END IF;
  UPDATE public.app_transfers SET pin_attempts = pin_attempts + 1 WHERE id = _transfer_id;
  RETURN CASE WHEN r.pin_attempts + 1 >= 5 THEN 'locked' ELSE 'wrong' END;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_app_transfer_pin(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_app_transfer_pin(uuid, text) TO service_role;
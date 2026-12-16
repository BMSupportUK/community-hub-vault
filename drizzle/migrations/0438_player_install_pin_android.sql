CREATE OR REPLACE FUNCTION public.player_desktop_install_pins_validate()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.platform NOT IN ('windows', 'mac', 'android') THEN RAISE EXCEPTION 'Unknown platform'; END IF;
  RETURN NEW;
END; $function$;
CREATE OR REPLACE FUNCTION public.player_feed_switch_type_check()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.switch_type NOT IN ('picture','sound','timing','frame_rate','provider_restart','stream_probe') THEN RAISE EXCEPTION 'Invalid switch type'; END IF;
  RETURN NEW;
END $function$;
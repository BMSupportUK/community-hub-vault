CREATE OR REPLACE FUNCTION public.app_builds_bm_player_tv_default()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.app_name = 'BM Player' AND NEW.file_name ILIKE '%.apk' THEN
    NEW.install_on_tv := true;
    NEW.sort_order := 0;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_builds_bm_player_tv_default ON public.app_builds;
CREATE TRIGGER app_builds_bm_player_tv_default BEFORE INSERT OR UPDATE ON public.app_builds
FOR EACH ROW EXECUTE FUNCTION public.app_builds_bm_player_tv_default();
UPDATE public.app_builds SET install_on_tv = true WHERE app_name = 'BM Player' AND file_name ILIKE '%.apk';
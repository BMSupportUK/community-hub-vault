CREATE TABLE public.status_maintenance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  details text CHECK (details IS NULL OR char_length(details) <= 5000),
  starts_at timestamptz NOT NULL,
  activated_at timestamptz,
  incident_id uuid REFERENCES public.status_incidents(id) ON DELETE SET NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX status_maintenance_pending_idx ON public.status_maintenance (starts_at) WHERE activated_at IS NULL;
CREATE INDEX status_maintenance_incident_idx ON public.status_maintenance (incident_id);

ALTER TABLE public.status_maintenance ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.status_maintenance FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.status_maintenance TO authenticated;
GRANT ALL ON public.status_maintenance TO service_role;

CREATE POLICY "maintenance read approved" ON public.status_maintenance
  FOR SELECT TO authenticated
  USING ((select NOT public.has_role((select auth.uid()), 'pending'::app_role))
     AND (select NOT public.has_role((select auth.uid()), 'banned'::app_role)));

CREATE POLICY "maintenance insert staff" ON public.status_maintenance
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role,'management'::app_role,'staff'::app_role]))
    AND activated_at IS NULL AND incident_id IS NULL);

-- Only entries that have not yet become an outage can be edited, and editing cannot mark them as sent.
CREATE POLICY "maintenance update staff" ON public.status_maintenance
  FOR UPDATE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role,'management'::app_role,'staff'::app_role]))
    AND activated_at IS NULL)
  WITH CHECK ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role,'management'::app_role,'staff'::app_role]))
    AND activated_at IS NULL AND incident_id IS NULL);

CREATE POLICY "maintenance delete staff" ON public.status_maintenance
  FOR DELETE TO authenticated
  USING ((select public.has_any_role((select auth.uid()), ARRAY['admin'::app_role,'management'::app_role,'staff'::app_role])));

CREATE TRIGGER status_maintenance_updated BEFORE UPDATE ON public.status_maintenance
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.activate_due_status_maintenance(_lead_minutes integer DEFAULT 5)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  v_incident uuid;
  v_count integer := 0;
BEGIN
  FOR r IN
    SELECT id, title, details, created_by
      FROM public.status_maintenance
     WHERE activated_at IS NULL
       AND starts_at <= now() + make_interval(mins => GREATEST(0, LEAST(COALESCE(_lead_minutes, 5), 60)))
     ORDER BY starts_at
     FOR UPDATE SKIP LOCKED
  LOOP
    INSERT INTO public.status_incidents (title, description, status, created_by)
    VALUES (left('Scheduled maintenance: ' || btrim(r.title), 200), NULLIF(btrim(COALESCE(r.details, '')), ''), 'identified', r.created_by)
    RETURNING id INTO v_incident;

    INSERT INTO public.status_incident_updates (incident_id, status, message, created_by)
    VALUES (v_incident, 'identified', 'Scheduled maintenance is starting. Some services may be unavailable until it is finished.', r.created_by);

    UPDATE public.status_maintenance
       SET activated_at = now(), incident_id = v_incident
     WHERE id = r.id;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.activate_due_status_maintenance(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_due_status_maintenance(integer) TO service_role;
CREATE TABLE public.order_panel_skips (order_id uuid PRIMARY KEY, created_by uuid, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, DELETE ON public.order_panel_skips TO authenticated;
GRANT ALL ON public.order_panel_skips TO service_role;
ALTER TABLE public.order_panel_skips ENABLE ROW LEVEL SECURITY;
CREATE POLICY "panel skips staff read" ON public.order_panel_skips FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'management'::app_role,'staff'::app_role]));
CREATE POLICY "panel skips admin insert" ON public.order_panel_skips FOR INSERT TO authenticated WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'management'::app_role]));
CREATE POLICY "panel skips admin delete" ON public.order_panel_skips FOR DELETE TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'management'::app_role]));
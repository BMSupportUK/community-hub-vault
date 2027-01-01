CREATE TABLE public.sports_fixture_postponements (
  blog_id uuid NOT NULL REFERENCES public.sports_blogs(id) ON DELETE CASCADE,
  fixture_path text NOT NULL,
  fixture_title text NOT NULL,
  postponed_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blog_id, fixture_path)
);

GRANT SELECT, INSERT ON public.sports_fixture_postponements TO authenticated;
GRANT ALL ON public.sports_fixture_postponements TO service_role;
ALTER TABLE public.sports_fixture_postponements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read postponements with the guide" ON public.sports_fixture_postponements
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.sports_blogs AS b
    WHERE b.id = sports_fixture_postponements.blog_id
  ));

CREATE POLICY "Admins postpone fixtures" ON public.sports_fixture_postponements
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    AND EXISTS (
      SELECT 1 FROM public.sports_blogs AS b
      WHERE b.id = sports_fixture_postponements.blog_id
    )
  );

COMMENT ON TABLE public.sports_fixture_postponements IS 'Admin-marked postponed fixture cards; guide text and private fixture pictures remain unchanged.';
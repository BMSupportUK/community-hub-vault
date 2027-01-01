DROP POLICY "Admins postpone fixtures" ON public.sports_fixture_postponements;
CREATE POLICY "Admins postpone fixtures" ON public.sports_fixture_postponements
  FOR INSERT TO authenticated
  WITH CHECK (
    (select public.has_role((select auth.uid()), 'admin'))
    AND EXISTS (
      SELECT 1 FROM public.sports_blogs AS b
      WHERE b.id = sports_fixture_postponements.blog_id
    )
  );
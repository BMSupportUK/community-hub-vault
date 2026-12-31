CREATE FUNCTION public.sports_guide_unread_count() RETURNS bigint LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
 SELECT count(*) FROM public.sports_blogs b
 JOIN public.profiles p ON p.id = auth.uid()
 LEFT JOIN public.sports_blog_reads r ON r.blog_id=b.id AND r.user_id=auth.uid()
 WHERE b.published AND b.body ~ '[0-9]{1,2}:[0-9]{2}'
 AND p.sports_blogs_baseline_at IS NOT NULL
 AND coalesce(b.updated_at,b.created_at)>p.sports_blogs_baseline_at
 AND (r.read_at IS NULL OR r.read_at<coalesce(b.updated_at,b.created_at));
$$;
REVOKE ALL ON FUNCTION public.sports_guide_unread_count() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sports_guide_unread_count() TO authenticated;
CREATE FUNCTION public.sports_guide_badge_ring() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM changed_rows) THEN
 PERFORM realtime.send('{}'::jsonb,'changed','sports-guide-badge',true);
 END IF;
 RETURN NULL;
END; $$;
CREATE FUNCTION public.sports_guide_reads_badge_ring() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner_id uuid;
BEGIN
 FOR owner_id IN SELECT DISTINCT user_id FROM changed_rows LOOP
 PERFORM realtime.send('{}'::jsonb,'changed','sports-guide-reads:'||owner_id::text,true);
 END LOOP;
 RETURN NULL;
END; $$;
REVOKE ALL ON FUNCTION public.sports_guide_badge_ring(), public.sports_guide_reads_badge_ring() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER sports_guide_badge_insert AFTER INSERT ON public.sports_blogs REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION public.sports_guide_badge_ring();
CREATE TRIGGER sports_guide_badge_update AFTER UPDATE ON public.sports_blogs REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION public.sports_guide_badge_ring();
CREATE TRIGGER sports_guide_badge_delete AFTER DELETE ON public.sports_blogs REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION public.sports_guide_badge_ring();
CREATE TRIGGER sports_guide_reads_badge_insert AFTER INSERT ON public.sports_blog_reads REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION public.sports_guide_reads_badge_ring();
CREATE TRIGGER sports_guide_reads_badge_update AFTER UPDATE ON public.sports_blog_reads REFERENCING NEW TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION public.sports_guide_reads_badge_ring();
CREATE TRIGGER sports_guide_reads_badge_delete AFTER DELETE ON public.sports_blog_reads REFERENCING OLD TABLE AS changed_rows FOR EACH STATEMENT EXECUTE FUNCTION public.sports_guide_reads_badge_ring();
CREATE POLICY "Sports guide badge private signals" ON realtime.messages FOR SELECT TO authenticated USING (realtime.topic()='sports-guide-badge' OR realtime.topic()='sports-guide-reads:'||auth.uid()::text);
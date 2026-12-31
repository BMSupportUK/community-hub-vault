CREATE OR REPLACE FUNCTION public.prune_sports_blog_fixture_cards(_id uuid, _cards jsonb, _expected jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  updated_count integer := 0;
BEGIN
  IF jsonb_typeof(_cards) <> 'array' THEN
    RETURN false;
  END IF;
  PERFORM set_config('sports_blogs.skip_auto', 'on', true);
  UPDATE public.sports_blogs
  SET fixture_cards = _cards
  WHERE id = _id AND fixture_cards = _expected;
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  PERFORM set_config('sports_blogs.skip_auto', 'off', true);
  RETURN updated_count > 0;
END;
$function$;

CREATE OR REPLACE FUNCTION public.unused_sports_fixture_card_paths(_only text[] DEFAULT NULL, _min_age interval DEFAULT interval '1 hour')
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'storage'
AS $function$
  SELECT o.name
  FROM storage.objects o
  WHERE o.bucket_id = 'sports-fixture-cards'
    AND (_only IS NULL OR o.name = ANY(_only))
    AND greatest(o.created_at, o.updated_at) <= now() - _min_age
    AND NOT EXISTS (
      SELECT 1 FROM public.sports_blogs b, jsonb_array_elements(b.fixture_cards) c
      WHERE c->>'path' = o.name)
    AND NOT EXISTS (
      SELECT 1 FROM public.discord_import_queue q,
           jsonb_array_elements(CASE WHEN jsonb_typeof(q.parsed_event->'fixture_cards') = 'array' THEN q.parsed_event->'fixture_cards' ELSE '[]'::jsonb END) c
      WHERE q.status NOT IN ('imported', 'discarded') AND c->>'path' = o.name)
  LIMIT 500
$function$;

REVOKE ALL ON FUNCTION public.prune_sports_blog_fixture_cards(uuid, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.unused_sports_fixture_card_paths(text[], interval) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prune_sports_blog_fixture_cards(uuid, jsonb, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.unused_sports_fixture_card_paths(text[], interval) TO service_role;
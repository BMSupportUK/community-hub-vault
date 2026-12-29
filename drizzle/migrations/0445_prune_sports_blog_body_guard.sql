DROP FUNCTION IF EXISTS public.prune_sports_blog_body(uuid, text);

CREATE FUNCTION public.prune_sports_blog_body(
  _id uuid,
  _body text,
  _expected_body text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  updated_count integer := 0;
BEGIN
  PERFORM set_config('sports_blogs.skip_auto', 'on', true);
  UPDATE public.sports_blogs
  SET body = _body
  WHERE id = _id
    AND (_expected_body IS NULL OR body IS NOT DISTINCT FROM _expected_body);
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  PERFORM set_config('sports_blogs.skip_auto', 'off', true);
  RETURN updated_count > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.prune_sports_blog_body(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prune_sports_blog_body(uuid, text, text) TO service_role;
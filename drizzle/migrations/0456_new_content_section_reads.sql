CREATE TABLE public.new_content_section_reads (user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, section text NOT NULL CHECK(section IN ('channel','category','movies','series')), read_at timestamptz NOT NULL, PRIMARY KEY(user_id,section));
GRANT SELECT ON public.new_content_section_reads TO authenticated;
GRANT ALL ON public.new_content_section_reads TO service_role;
ALTER TABLE public.new_content_section_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own content positions" ON public.new_content_section_reads FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));
CREATE FUNCTION public.mark_new_content_section_read(_section text, _through timestamptz) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
IF _section NOT IN ('channel','category','movies','series') OR _through IS NULL THEN RAISE EXCEPTION 'Invalid section'; END IF;
INSERT INTO public.new_content_section_reads(user_id,section,read_at) VALUES(auth.uid(),_section,LEAST(_through,now())) ON CONFLICT(user_id,section) DO UPDATE SET read_at=GREATEST(new_content_section_reads.read_at,EXCLUDED.read_at);
END; $$;
REVOKE ALL ON FUNCTION public.mark_new_content_section_read(text,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.mark_new_content_section_read(text,timestamptz) TO authenticated;
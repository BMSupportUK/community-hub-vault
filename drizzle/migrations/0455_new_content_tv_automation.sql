CREATE TABLE public.new_content_tv_state (id integer PRIMARY KEY CHECK(id=1), baseline_at timestamptz, last_count integer NOT NULL DEFAULT 0);
GRANT ALL ON public.new_content_tv_state TO service_role;
ALTER TABLE public.new_content_tv_state ENABLE ROW LEVEL SECURITY;
INSERT INTO public.new_content_tv_state(id) VALUES(1);
CREATE TABLE public.new_content_tv_seen (kind text NOT NULL CHECK(kind IN ('channel','category')), provider_id text NOT NULL, PRIMARY KEY(kind,provider_id));
GRANT ALL ON public.new_content_tv_seen TO service_role;
ALTER TABLE public.new_content_tv_seen ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.ingest_new_content_tv(_rows jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE st public.new_content_tv_state; n integer; posted integer:=0;
BEGIN
SELECT * INTO st FROM public.new_content_tv_state WHERE id=1 FOR UPDATE;
IF jsonb_typeof(_rows)<>'array' THEN RAISE EXCEPTION 'Invalid catalogue'; END IF;
n:=jsonb_array_length(_rows);
IF n=0 OR n>50000 OR (st.last_count>0 AND (n<st.last_count*0.8 OR n>st.last_count*1.2)) THEN RAISE EXCEPTION 'Unhealthy catalogue; baseline preserved'; END IF;
IF EXISTS(SELECT 1 FROM jsonb_to_recordset(_rows) AS r(kind text,id text,title text,category text) WHERE kind IS NULL OR kind NOT IN('channel','category') OR id IS NULL OR id !~ '^[0-9]{1,20}$' OR title IS NULL OR length(title) NOT BETWEEN 1 AND 300) THEN RAISE EXCEPTION 'Invalid catalogue row'; END IF;
WITH fresh AS (INSERT INTO public.new_content_tv_seen(kind,provider_id) SELECT DISTINCT r.kind,r.id FROM jsonb_to_recordset(_rows) AS r(kind text,id text) ON CONFLICT DO NOTHING RETURNING kind,provider_id), added AS (INSERT INTO public.new_content_posts(kind,title,description) SELECT f.kind,r.title,CASE WHEN f.kind='channel' THEN 'TV → '||r.category ELSE 'New TV category' END FROM fresh f JOIN jsonb_to_recordset(_rows) AS r(kind text,id text,title text,category text) ON r.kind=f.kind AND r.id=f.provider_id WHERE st.baseline_at IS NOT NULL RETURNING id) SELECT count(*) INTO posted FROM added;
UPDATE public.new_content_tv_state SET baseline_at=coalesce(st.baseline_at,now()),last_count=n WHERE id=1;
RETURN jsonb_build_object('count',n,'posted',posted,'baseline',st.baseline_at IS NULL);
END $$;
REVOKE ALL ON FUNCTION public.ingest_new_content_tv(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_new_content_tv(jsonb) TO service_role;
CREATE FUNCTION public.expire_new_content_tv() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE n integer; BEGIN DELETE FROM public.new_content_posts WHERE created_at<=now()-interval '7 days'; GET DIAGNOSTICS n=ROW_COUNT; RETURN n; END $$;
REVOKE ALL ON FUNCTION public.expire_new_content_tv() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.expire_new_content_tv() TO service_role;
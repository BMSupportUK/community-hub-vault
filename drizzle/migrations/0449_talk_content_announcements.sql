CREATE TABLE public.talk_content_catalog_state (kind text PRIMARY KEY CHECK(kind IN ('film','series')), baseline_at timestamptz, last_count integer NOT NULL DEFAULT 0, checked_at timestamptz);
GRANT ALL ON public.talk_content_catalog_state TO service_role;
ALTER TABLE public.talk_content_catalog_state ENABLE ROW LEVEL SECURITY;
INSERT INTO public.talk_content_catalog_state(kind) VALUES ('film'),('series');
CREATE TABLE public.talk_content_seen (kind text NOT NULL CHECK(kind IN ('film','series')), content_id text NOT NULL, title text NOT NULL, poster_url text, release_year text NOT NULL DEFAULT '', category text NOT NULL DEFAULT '', modified text NOT NULL DEFAULT '', episode_seen jsonb, episodes_checked_at timestamptz, episodes_pending boolean NOT NULL DEFAULT true, PRIMARY KEY(kind,content_id));
GRANT ALL ON public.talk_content_seen TO service_role;
ALTER TABLE public.talk_content_seen ENABLE ROW LEVEL SECURITY;
CREATE INDEX talk_content_episode_queue ON public.talk_content_seen(kind,episodes_pending,episodes_checked_at,content_id);
CREATE TABLE public.talk_content_announcements (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), channel_id uuid NOT NULL REFERENCES public.chat_channels(id) ON DELETE CASCADE, announcement_key text NOT NULL UNIQUE, title text NOT NULL, poster_url text, label text NOT NULL, details text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT (now()+interval '7 days'));
CREATE INDEX talk_content_channel_created ON public.talk_content_announcements(channel_id,created_at DESC,id);
CREATE INDEX talk_content_expiry ON public.talk_content_announcements(expires_at);
GRANT SELECT ON public.talk_content_announcements TO authenticated;
GRANT ALL ON public.talk_content_announcements TO service_role;
ALTER TABLE public.talk_content_announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff and subscribers read unexpired automatic posters" ON public.talk_content_announcements FOR SELECT TO authenticated USING (expires_at > now() AND public.has_any_role(auth.uid(),ARRAY['admin','management','staff','moderator','subscriber']::public.app_role[]) AND NOT public.has_any_role(auth.uid(),ARRAY['pending','banned']::public.app_role[]) AND public.can_in_channel(auth.uid(),channel_id,'view'));
CREATE FUNCTION public.talk_content_ingest(_kind text, _rows jsonb, _baseline boolean) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; inserted_id text; posted integer:=0; target uuid;
BEGIN
IF _kind NOT IN ('film','series') OR jsonb_typeof(_rows)<>'array' OR jsonb_array_length(_rows)>500 THEN RAISE EXCEPTION 'Invalid catalogue batch'; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended('talk-content-'||_kind,0));
SELECT id INTO target FROM public.chat_channels WHERE slug=CASE WHEN _kind='film' THEN 'new-films' ELSE 'new-series' END;
IF target IS NULL THEN RAISE EXCEPTION 'Announcement channel missing'; END IF;
FOR r IN SELECT value FROM jsonb_array_elements(_rows) LOOP
inserted_id:=NULL;
INSERT INTO public.talk_content_seen(kind,content_id,title,poster_url,release_year,category,modified) VALUES (_kind,r->>'id',r->>'title',r->>'poster',coalesce(r->>'year',''),coalesce(r->>'category',''),coalesce(r->>'modified','')) ON CONFLICT DO NOTHING RETURNING content_id INTO inserted_id;
IF inserted_id IS NOT NULL AND NOT _baseline THEN
INSERT INTO public.talk_content_announcements(channel_id,announcement_key,title,poster_url,label,details) VALUES (target,_kind||':'||inserted_id,r->>'title',r->>'poster',CASE WHEN _kind='film' THEN 'New film added' ELSE 'New series added' END,concat_ws(' · ',nullif(r->>'year',''),nullif(r->>'category',''))) ON CONFLICT DO NOTHING;
IF FOUND THEN posted:=posted+1; END IF;
END IF;
UPDATE public.talk_content_seen SET title=r->>'title',poster_url=r->>'poster',release_year=coalesce(r->>'year',''),category=coalesce(r->>'category',''),episodes_pending=episodes_pending OR modified IS DISTINCT FROM coalesce(r->>'modified',''),modified=coalesce(r->>'modified','') WHERE kind=_kind AND content_id=r->>'id' AND (title,poster_url,release_year,category,modified) IS DISTINCT FROM (r->>'title',r->>'poster',coalesce(r->>'year',''),coalesce(r->>'category',''),coalesce(r->>'modified',''));
END LOOP;
RETURN posted;
END $$;
REVOKE ALL ON FUNCTION public.talk_content_ingest(text,jsonb,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.talk_content_ingest(text,jsonb,boolean) TO service_role;
CREATE FUNCTION public.talk_content_episodes(_id text,_episodes jsonb) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE previous jsonb; next_seen jsonb; additions jsonb; r record; target uuid; title_value text; poster_value text; posted integer:=0;
BEGIN
IF jsonb_typeof(_episodes)<>'array' OR jsonb_array_length(_episodes)>5000 THEN RAISE EXCEPTION 'Invalid episodes'; END IF;
SELECT episode_seen,title,poster_url INTO previous,title_value,poster_value FROM public.talk_content_seen WHERE kind='series' AND content_id=_id FOR UPDATE;
IF NOT FOUND OR jsonb_array_length(_episodes)=0 THEN RETURN 0; END IF;
SELECT coalesce(jsonb_agg(value),'[]'::jsonb) INTO additions FROM jsonb_array_elements(_episodes) WHERE previous IS NOT NULL AND NOT previous ? (value->>'key');
SELECT coalesce(jsonb_object_agg(value->>'key',true),'{}'::jsonb) INTO next_seen FROM jsonb_array_elements(_episodes);
IF jsonb_array_length(additions)>0 THEN
SELECT id INTO target FROM public.chat_channels WHERE slug='new-series';
INSERT INTO public.talk_content_announcements(channel_id,announcement_key,title,poster_url,label,details) VALUES (target,'episodes:'||_id||':'||md5(additions::text),title_value,poster_value,'New episodes added',(SELECT string_agg(value->>'label',E'\n') FROM jsonb_array_elements(additions))) ON CONFLICT DO NOTHING;
IF FOUND THEN posted:=1; END IF;
END IF;
UPDATE public.talk_content_seen SET episode_seen=coalesce(previous,'{}'::jsonb)||next_seen,episodes_checked_at=now(),episodes_pending=false WHERE kind='series' AND content_id=_id;
RETURN posted;
END $$;
REVOKE ALL ON FUNCTION public.talk_content_episodes(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.talk_content_episodes(text,jsonb) TO service_role;
CREATE FUNCTION public.talk_content_doorbell() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE c uuid;
BEGIN
FOR c IN SELECT DISTINCT channel_id FROM new_rows LOOP PERFORM realtime.send('{}'::jsonb,'changed','talk-content:'||c::text,true); END LOOP;
RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.talk_content_doorbell() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER talk_content_insert_ring AFTER INSERT ON public.talk_content_announcements REFERENCING NEW TABLE AS new_rows FOR EACH STATEMENT EXECUTE FUNCTION public.talk_content_doorbell();
CREATE POLICY "Allowed viewers hear Talk poster updates" ON realtime.messages FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.chat_channels c WHERE c.slug IN ('new-films','new-series') AND realtime.topic()='talk-content:'||c.id::text AND public.can_in_channel(auth.uid(),c.id,'view') AND public.has_any_role(auth.uid(),ARRAY['admin','management','staff','moderator','subscriber']::public.app_role[]) AND NOT public.has_any_role(auth.uid(),ARRAY['pending','banned']::public.app_role[])));
CREATE OR REPLACE FUNCTION public.cleanup_old_chat_messages() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_deleted integer;
BEGIN
WITH del AS (DELETE FROM public.chat_messages cm USING public.chat_channels c WHERE cm.channel_id=c.id AND cm.created_at<now()-interval '24 hours' AND cm.pinned_at IS NULL AND c.slug NOT IN ('welcome','rules','new-films','new-series') RETURNING cm.id) SELECT count(*) INTO v_deleted FROM del;
RETURN v_deleted;
END $$;
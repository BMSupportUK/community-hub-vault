CREATE OR REPLACE FUNCTION public.talk_content_mark_catalog_seen() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN IF TG_OP='INSERT' THEN NEW.catalog_seen_at:=now(); END IF; RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.talk_content_episodes(_id text,_episodes jsonb) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE previous jsonb; next_seen jsonb; additions jsonb; target uuid; title_value text; poster_value text; posted integer:=0; summary text; count_added integer;
BEGIN
IF jsonb_typeof(_episodes)<>'array' OR jsonb_array_length(_episodes)>5000 THEN RAISE EXCEPTION 'Invalid episodes'; END IF;
SELECT episode_seen,title,poster_url INTO previous,title_value,poster_value FROM public.talk_content_seen WHERE kind='series' AND content_id=_id FOR UPDATE;
IF NOT FOUND OR jsonb_array_length(_episodes)=0 THEN RETURN 0; END IF;
SELECT coalesce(jsonb_agg(value),'[]'::jsonb) INTO additions FROM jsonb_array_elements(_episodes) WHERE previous IS NOT NULL AND NOT previous ? (value->>'key');
SELECT coalesce(jsonb_object_agg(value->>'key',true),'{}'::jsonb) INTO next_seen FROM jsonb_array_elements(_episodes);
count_added:=jsonb_array_length(additions);
IF count_added>0 THEN
SELECT string_agg(value->>'label',E'\n') INTO summary FROM (SELECT value FROM jsonb_array_elements(additions) LIMIT 20) a;
IF count_added>20 THEN summary:=summary||E'\n+ '||(count_added-20)::text||' more new episodes'; END IF;
SELECT id INTO target FROM public.chat_channels WHERE slug='new-series';
INSERT INTO public.talk_content_announcements(channel_id,announcement_key,title,poster_url,label,details) VALUES (target,'episodes:'||_id||':'||md5(additions::text),title_value,poster_value,'New episodes added',summary) ON CONFLICT DO NOTHING;
IF FOUND THEN posted:=1; END IF;
END IF;
UPDATE public.talk_content_seen SET episode_seen=coalesce(previous,'{}'::jsonb)||next_seen,episodes_checked_at=now(),episodes_pending=false WHERE kind='series' AND content_id=_id;
RETURN posted;
END $$;
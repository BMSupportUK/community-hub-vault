ALTER TABLE public.talk_content_announcements ADD COLUMN category text NOT NULL DEFAULT '';
CREATE FUNCTION public.talk_content_poster_category() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
SELECT s.category INTO NEW.category FROM public.talk_content_seen s WHERE s.kind=CASE split_part(NEW.announcement_key,':',1) WHEN 'film' THEN 'film' WHEN 'series' THEN 'series' WHEN 'episodes' THEN 'series' END AND s.content_id=split_part(NEW.announcement_key,':',2);
NEW.category:=coalesce(NEW.category,'');
RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.talk_content_poster_category() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER talk_content_fill_category BEFORE INSERT ON public.talk_content_announcements FOR EACH ROW EXECUTE FUNCTION public.talk_content_poster_category();
UPDATE public.talk_content_announcements a SET category=s.category FROM public.talk_content_seen s WHERE s.kind=CASE split_part(a.announcement_key,':',1) WHEN 'film' THEN 'film' WHEN 'series' THEN 'series' WHEN 'episodes' THEN 'series' END AND s.content_id=split_part(a.announcement_key,':',2);
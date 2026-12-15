CREATE OR REPLACE FUNCTION public.connect_ticket_helper_code(_ticket_id uuid, _code text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE t public.tickets; s public.tv_remote_sessions; fail_kind text; now_at timestamptz := now(); code_hash_value text;
BEGIN
 SELECT * INTO t FROM public.tickets WHERE id = _ticket_id FOR UPDATE;
 IF NOT FOUND OR auth.uid() IS NULL OR t.user_id <> auth.uid() THEN RAISE EXCEPTION 'Only the ticket customer can connect their Device'; END IF;
 IF t.status = 'closed' THEN RAISE EXCEPTION 'This ticket is closed'; END IF;
 IF _code IS NULL OR _code !~ '^[0-9]{6}$' THEN RETURN 'invalid'; END IF;
 code_hash_value := encode(sha256(convert_to(_code, 'UTF8')), 'hex');
 -- The same live code typed twice is still a success.
 IF EXISTS(SELECT 1 FROM public.tv_remote_sessions WHERE link_kind = 'ticket' AND link_id = t.id AND status IN ('pending','claimed','active') AND expires_at > now_at AND code_hash = code_hash_value) THEN RETURN 'ok'; END IF;
 -- A share staff have answered or that is running is never replaced.
 IF EXISTS(SELECT 1 FROM public.tv_remote_sessions WHERE link_kind = 'ticket' AND link_id = t.id AND status IN ('claimed','active') AND expires_at > now_at) THEN RETURN 'busy'; END IF;
 fail_kind := 'ticket_code_failed:' || t.id::text;
 IF (SELECT count(*) FROM public.tv_remote_events WHERE actor_id = auth.uid() AND kind = fail_kind AND created_at > now_at - interval '10 minutes') >= 8 THEN RETURN 'locked'; END IF;
 SELECT * INTO s FROM public.tv_remote_sessions WHERE code_hash = code_hash_value AND status = 'pending' AND expires_at > now_at AND link_id IS NULL AND requested_at IS NULL FOR UPDATE;
 IF NOT FOUND THEN
   INSERT INTO public.tv_remote_events(actor_id, kind) VALUES (auth.uid(), fail_kind);
   RETURN 'invalid';
 END IF;
 -- A new code replaces an earlier one staff have not answered yet.
 UPDATE public.tv_remote_sessions SET status = 'expired' WHERE link_kind = 'ticket' AND link_id = t.id AND status = 'pending' AND id <> s.id;
 UPDATE public.tv_remote_sessions SET link_kind = 'ticket', link_id = t.id, requested_at = now_at WHERE id = s.id;
 INSERT INTO public.tv_remote_events(session_id, actor_id, kind) VALUES (s.id, auth.uid(), 'customer_requested');
 INSERT INTO public.ticket_remote_setup(ticket_id, device, completed_at, updated_at)
 VALUES (t.id, CASE WHEN s.device_name ILIKE 'AFT%' THEN 'amazon' ELSE 'android' END, now_at, now_at)
 ON CONFLICT (ticket_id) DO UPDATE SET completed_at = now_at, updated_at = now_at;
 INSERT INTO public.staff_notifications(kind, title, body, link_path, entity_id)
 VALUES ('tv_help', 'Ticket screen share ready', 'The customer entered their Device code for ticket: ' || t.subject, '/tickets?id=' || t.id::text || '&tab=screen', s.id);
 RETURN 'ok';
END $function$;
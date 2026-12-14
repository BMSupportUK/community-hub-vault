ALTER POLICY "gate app read own or staff" ON public.gate_applications USING (user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','management','staff','moderator']::public.app_role[]));
ALTER POLICY "gate app update staff" ON public.gate_applications USING (public.has_any_role(auth.uid(), ARRAY['admin','management']::public.app_role[])) WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','management']::public.app_role[]));
ALTER POLICY "gate msg read participants" ON private.gate_messages USING (EXISTS (SELECT 1 FROM public.gate_applications a WHERE a.id = gate_messages.application_id AND a.user_id = auth.uid()) OR public.has_any_role(auth.uid(), ARRAY['admin','management','staff','moderator']::public.app_role[]));
ALTER POLICY "gate msg insert participants" ON private.gate_messages WITH CHECK (sender_id = auth.uid() AND (EXISTS (SELECT 1 FROM public.gate_applications a WHERE a.id = gate_messages.application_id AND a.user_id = auth.uid()) OR public.has_any_role(auth.uid(), ARRAY['admin','management','staff','moderator']::public.app_role[])));
DO $migration$ DECLARE definition text; BEGIN
SELECT pg_get_viewdef('public.gate_messages'::regclass, true) INTO definition;
IF position('''moderator''::app_role' in definition) = 0 THEN RAISE EXCEPTION 'Expected gate message view role check missing'; END IF;
definition := replace(definition, '''moderator''::app_role', '''staff''::app_role, ''moderator''::app_role');
EXECUTE 'CREATE OR REPLACE VIEW public.gate_messages AS ' || definition;
SELECT pg_get_functiondef('public.tg_gate_messages_iud()'::regprocedure) INTO definition;
IF position('array[''admin'',''management'',''moderator'']' in definition) = 0 THEN RAISE EXCEPTION 'Expected gate message handler role check missing'; END IF;
definition := replace(definition, 'array[''admin'',''management'',''moderator'']', 'array[''admin'',''management'',''staff'',''moderator'']');
definition := replace(definition, 'ur.role in (''admin'',''management'',''moderator'')', 'ur.role in (''admin'',''management'',''staff'',''moderator'')');
EXECUTE definition;
END $migration$;
ALTER POLICY "Gate staff upload screenshots" ON storage.objects WITH CHECK (bucket_id = 'gate-screenshots' AND (storage.foldername(name))[2] = auth.uid()::text AND public.has_any_role(auth.uid(), ARRAY['admin','management','staff','moderator']::public.app_role[]) AND EXISTS (SELECT 1 FROM public.gate_applications a WHERE a.id::text = (storage.foldername(name))[1] AND a.status = 'pending'));
ALTER POLICY "Gate staff remove own screenshots" ON storage.objects USING (bucket_id = 'gate-screenshots' AND (storage.foldername(name))[2] = auth.uid()::text AND public.has_any_role(auth.uid(), ARRAY['admin','management','staff','moderator']::public.app_role[]));
ALTER POLICY "Participants read gate screenshots" ON storage.objects USING (bucket_id = 'gate-screenshots' AND EXISTS (SELECT 1 FROM public.gate_applications a WHERE a.id::text = (storage.foldername(name))[1] AND (a.user_id = auth.uid() OR public.has_any_role(auth.uid(), ARRAY['admin','management','staff','moderator']::public.app_role[]))));
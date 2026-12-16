CREATE FUNCTION public.admin_customer_player_links() RETURNS TABLE(customer_id uuid, account_id uuid, login text, device_count bigint) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,pg_catalog AS $$
BEGIN
 IF NOT public.has_any_role(auth.uid(),ARRAY['admin','management','staff']::public.app_role[]) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN QUERY SELECT coalesce(d.user_id,o.manual_customer_id,o.id),d.credential_id,d.iptv_username,count(*) FROM public.player_devices d LEFT JOIN public.player_offsite_customers o ON o.id=d.offsite_customer_id WHERE d.linked_at IS NOT NULL AND coalesce(d.user_id,o.manual_customer_id,o.id) IS NOT NULL GROUP BY 1,2,3;
END $$;
REVOKE ALL ON FUNCTION public.admin_customer_player_links() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_customer_player_links() TO authenticated,service_role;
CREATE FUNCTION public.admin_link_manual_player(p_customer uuid,p_account uuid,p_code_hash text) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private,pg_catalog AS $$
DECLARE c jsonb; a jsonb; code public.player_link_codes%ROWTYPE; device public.player_devices%ROWTYPE; issued record; pw text; login_name text; expiry timestamptz;
BEGIN
 IF NOT public.has_any_role(auth.uid(),ARRAY['admin','management','staff']::public.app_role[]) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT value INTO c FROM jsonb_array_elements(public.admin_customer_subscription_list()) WHERE value->>'userId'=p_customer::text AND NOT coalesce((value->>'hasSiteAccount')::boolean,false);
 IF c IS NULL OR NOT private.is_manual_customer_id(p_customer) THEN RAISE EXCEPTION 'This customer is no longer a manual customer. Refresh the list.'; END IF;
 SELECT value INTO a FROM jsonb_array_elements(c->'accounts') WHERE value->>'id'=p_account::text;
 IF a IS NULL THEN RAISE EXCEPTION 'Choose a saved login belonging to this customer.'; END IF;
 login_name:=a->>'login'; expiry:=(a->>'expiresAt')::timestamptz;
 SELECT private.app_decrypt(cr.password_enc) INTO pw FROM private.app_credentials cr WHERE (cr.id=p_account AND cr.owner_id=p_customer) OR cr.order_id=p_account ORDER BY cr.created_at DESC LIMIT 1;
 IF nullif(pw,'') IS NULL THEN SELECT private.app_decrypt(pc.password_enc) INTO pw FROM private.pending_order_credentials pc WHERE pc.order_id=p_account; END IF;
 IF nullif(login_name,'') IS NULL OR nullif(pw,'') IS NULL THEN RAISE EXCEPTION 'Save the customer’s app login and password before linking BM Player.'; END IF;
 SELECT * INTO code FROM public.player_link_codes WHERE code_hash=p_code_hash FOR UPDATE;
 IF code.device_id IS NULL OR code.used_at IS NOT NULL OR code.expires_at<=now() THEN RAISE EXCEPTION 'That code is wrong, expired or already used. Ask for the code on BM Player.'; END IF;
 SELECT * INTO device FROM public.player_devices WHERE id=code.device_id FOR UPDATE;
 IF device.id IS NULL THEN RAISE EXCEPTION 'That device is no longer available. Ask for a new code.'; END IF;
 IF device.user_id IS NOT NULL OR device.offsite_customer_id IS NOT NULL THEN RAISE EXCEPTION 'This device is already linked to an account.'; END IF;
 SELECT * INTO issued FROM public.issue_manual_player_customer(p_customer,coalesce(c->>'username',c->>'displayName','Customer'),'',login_name,expiry,auth.uid());
 UPDATE public.player_devices SET offsite_customer_id=issued.id,linked_at=now(),iptv_username=login_name WHERE id=device.id;
 INSERT INTO public.player_pending_credentials(device_id,username,password,created_at) VALUES(device.id,login_name,pw,now()) ON CONFLICT(device_id) DO UPDATE SET username=excluded.username,password=excluded.password,created_at=excluded.created_at;
 UPDATE public.player_link_codes SET used_at=now() WHERE code_hash=p_code_hash;
 RETURN issued.number;
END $$;
REVOKE ALL ON FUNCTION public.admin_link_manual_player(uuid,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_link_manual_player(uuid,uuid,text) TO authenticated,service_role;
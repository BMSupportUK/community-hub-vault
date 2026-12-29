CREATE FUNCTION public.admin_manual_customer_email(p_customer_id uuid) RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public,private AS $$
DECLARE v_email text;
BEGIN
 IF NOT public.has_any_role(auth.uid(),ARRAY['admin','management']::public.app_role[]) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(public.admin_customer_subscription_list()) c WHERE c->>'userId'=p_customer_id::text AND NOT coalesce((c->>'hasSiteAccount')::boolean,false)) THEN RAISE EXCEPTION 'Manual customer not found'; END IF;
 SELECT email INTO v_email FROM public.manual_name_customers WHERE id=p_customer_id;
 IF NOT FOUND THEN SELECT private.app_decrypt(email_enc) INTO v_email FROM private.orders WHERE id=p_customer_id; END IF;
 RETURN coalesce(v_email,'');
END $$;
CREATE FUNCTION public.admin_set_manual_customer_email(p_customer_id uuid,p_email text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$
DECLARE v_email text:=lower(btrim(coalesce(p_email,'')));
BEGIN
 PERFORM public.admin_manual_customer_email(p_customer_id);
 IF v_email<>'' AND (length(v_email)>254 OR v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN RAISE EXCEPTION 'Enter a valid email address with no extra words or spaces'; END IF;
 IF EXISTS(SELECT 1 FROM public.manual_name_customers WHERE id=p_customer_id) THEN
 UPDATE public.manual_name_customers SET email=nullif(v_email,'') WHERE id=p_customer_id;
 ELSE
 UPDATE private.orders SET email_enc=public.app_encrypt(v_email) WHERE id=p_customer_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Manual customer not found'; END IF;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_manual_customer_email(uuid),public.admin_set_manual_customer_email(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_manual_customer_email(uuid),public.admin_set_manual_customer_email(uuid,text) TO authenticated;
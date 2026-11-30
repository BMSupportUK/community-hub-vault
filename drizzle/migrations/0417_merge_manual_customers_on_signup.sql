ALTER TABLE public.password_change_required ADD COLUMN IF NOT EXISTS reason text;

CREATE TABLE public.manual_customer_merges (
  manual_customer_id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  merged_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX manual_customer_merges_user_idx ON public.manual_customer_merges(user_id);
GRANT SELECT ON public.manual_customer_merges TO authenticated;
GRANT ALL ON public.manual_customer_merges TO service_role;
ALTER TABLE public.manual_customer_merges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin and management read manual customer merges" ON public.manual_customer_merges
  FOR SELECT TO authenticated USING (public.has_any_role(auth.uid(), ARRAY['admin','management']::public.app_role[]));

-- Moves a manual customer's records into the confirmed site account with the same email.
CREATE OR REPLACE FUNCTION public.merge_manual_customer_into(p_user uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private' AS $$
DECLARE v_email text; v_ids uuid[]; v_m uuid; v_max int; v_pending record; v_orders uuid[];
BEGIN
  SELECT lower(btrim(email)) INTO v_email FROM auth.users WHERE id = p_user AND email_confirmed_at IS NOT NULL;
  IF coalesce(v_email,'') = '' THEN RETURN 0; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user) THEN RETURN 0; END IF;
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_user AND role IN ('admin','management','staff','moderator','banned','rejected')) THEN RETURN 0; END IF;
  -- Two contact records with one email are ambiguous: staff sort those by hand.
  IF (SELECT count(*) FROM public.manual_name_customers n WHERE lower(btrim(n.email)) = v_email
       AND NOT EXISTS (SELECT 1 FROM public.manual_customer_merges mm WHERE mm.manual_customer_id = n.id)) > 1 THEN RETURN 0; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('manual-merge:' || p_user::text));

  SELECT array_agg(DISTINCT s.id) INTO v_ids FROM (
    SELECT n.id FROM public.manual_name_customers n WHERE lower(btrim(n.email)) = v_email
    UNION
    SELECT coalesce(l.renewal_customer_id, o.id) FROM private.orders o
      LEFT JOIN public.order_checkout_links l ON l.order_id = o.id
     WHERE (o.customer_type = 'manual' OR o.order_ref LIKE 'MANUAL-%') AND o.status::text <> 'cancelled'
       AND o.email_enc IS NOT NULL AND lower(btrim(private.app_decrypt(o.email_enc))) = v_email
  ) s
  WHERE NOT EXISTS (SELECT 1 FROM public.manual_customer_merges mm WHERE mm.manual_customer_id = s.id)
    AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = s.id);
  IF v_ids IS NULL THEN RETURN 0; END IF;

  FOREACH v_m IN ARRAY v_ids LOOP
    INSERT INTO public.manual_customer_merges(manual_customer_id, user_id) VALUES (v_m, p_user);

    SELECT array_agg(o.id) INTO v_orders FROM private.orders o LEFT JOIN public.order_checkout_links l ON l.order_id = o.id
     WHERE (o.customer_type = 'manual' OR o.order_ref LIKE 'MANUAL-%') AND coalesce(l.renewal_customer_id, o.id) = v_m;
    v_orders := coalesce(v_orders, ARRAY[]::uuid[]);

    UPDATE private.orders SET user_id = p_user WHERE id = ANY(v_orders) AND (user_id IS NULL OR user_id = v_m);
    UPDATE public.order_checkout_links SET claimed_by = p_user WHERE order_id = ANY(v_orders) AND claimed_by IS NULL;

    -- App logins already on the manual record or its orders, renumbered after the account's own.
    SELECT coalesce(max(account_number), 0) INTO v_max FROM private.app_credentials WHERE owner_id = p_user;
    UPDATE private.app_credentials c SET owner_id = p_user, account_number = v_max + r.rn, updated_at = now()
      FROM (SELECT id, row_number() OVER (ORDER BY account_number NULLS LAST, created_at) rn FROM private.app_credentials
             WHERE owner_id = v_m OR (owner_id IS NULL AND order_id = ANY(v_orders))) r
     WHERE c.id = r.id;

    -- Logins waiting for the order to be claimed become the customer's.
    FOR v_pending IN SELECT * FROM private.pending_order_credentials WHERE order_id = ANY(v_orders) FOR UPDATE LOOP
      SELECT coalesce(max(account_number), 0) + 1 INTO v_max FROM private.app_credentials WHERE owner_id = p_user;
      INSERT INTO private.app_credentials (id, owner_id, app_login_name, account_type, account_number, password_enc, expiry_at, created_by, created_at, updated_at, order_id)
      VALUES (gen_random_uuid(), p_user, v_pending.app_login_name, v_pending.account_type, v_max, v_pending.password_enc, v_pending.expiry_at, v_pending.created_by, now(), now(), v_pending.order_id);
      DELETE FROM private.pending_order_credentials WHERE order_id = v_pending.order_id;
    END LOOP;

    UPDATE public.customer_account_packages a SET customer_id = p_user WHERE a.customer_id = v_m
      AND NOT EXISTS (SELECT 1 FROM public.customer_account_packages x WHERE x.customer_id = p_user AND x.account_id = a.account_id);
    UPDATE public.customer_account_renewal_dates a SET customer_id = p_user WHERE a.customer_id = v_m
      AND NOT EXISTS (SELECT 1 FROM public.customer_account_renewal_dates x WHERE x.customer_id = p_user AND x.account_id = a.account_id);
    UPDATE public.customer_package_allocations SET customer_id = p_user WHERE customer_id = v_m
      AND NOT EXISTS (SELECT 1 FROM public.customer_package_allocations WHERE customer_id = p_user);
    INSERT INTO public.customer_subscription_history(customer_id, first_subscription_date, updated_by, updated_at)
      SELECT p_user, first_subscription_date, updated_by, now() FROM public.customer_subscription_history WHERE customer_id = v_m
      ON CONFLICT (customer_id) DO UPDATE SET first_subscription_date = least(public.customer_subscription_history.first_subscription_date, excluded.first_subscription_date);
    INSERT INTO public.customer_renewal_date_corrections(customer_id, renewed_date, updated_by, updated_at)
      SELECT p_user, renewed_date, updated_by, now() FROM public.customer_renewal_date_corrections WHERE customer_id = v_m
      ON CONFLICT (customer_id) DO UPDATE SET renewed_date = greatest(public.customer_renewal_date_corrections.renewed_date, excluded.renewed_date);
  END LOOP;

  INSERT INTO public.manually_added_customers(user_id, created_by) VALUES (p_user, p_user) ON CONFLICT (user_id) DO NOTHING;
  DELETE FROM public.user_roles WHERE user_id = p_user AND role IN ('pending','nonsubscriber');
  INSERT INTO public.user_roles(user_id, role) VALUES (p_user, 'subscriber') ON CONFLICT (user_id, role) DO NOTHING;
  UPDATE public.gate_applications SET status = 'approved' WHERE user_id = p_user AND status = 'pending';
  INSERT INTO public.password_change_required(user_id, set_by, reason) VALUES (p_user, p_user, 'manual_merge')
    ON CONFLICT (user_id) DO UPDATE SET reason = 'manual_merge';
  RETURN array_length(v_ids, 1);
END $$;
REVOKE ALL ON FUNCTION public.merge_manual_customer_into(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.handle_manual_customer_merge()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND (TG_OP = 'INSERT' OR OLD.email_confirmed_at IS NULL) THEN
    BEGIN
      PERFORM public.merge_manual_customer_into(NEW.id);
    EXCEPTION WHEN others THEN
      RAISE WARNING 'Manual customer merge skipped for %: %', NEW.id, SQLERRM;
    END;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.handle_manual_customer_merge() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER zz_on_auth_user_manual_merge AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_manual_customer_merge();

CREATE OR REPLACE FUNCTION public.admin_manual_customer_emails()
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $function$
BEGIN
 IF NOT public.has_any_role(auth.uid(),ARRAY['admin','management']::public.app_role[]) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',n.id,'email',n.email)),'[]'::jsonb) FROM public.manual_name_customers n WHERE nullif(btrim(n.email),'') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.manual_customer_merges mm WHERE mm.manual_customer_id=n.id));
END $function$;

CREATE OR REPLACE FUNCTION public.admin_customer_subscriptions()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
DECLARE result jsonb;
BEGIN
 IF NOT public.has_any_role(auth.uid(),ARRAY['admin','management','staff']::public.app_role[]) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 WITH paid AS (
  SELECT o.*, CASE WHEN o.customer_type='manual' OR o.order_ref LIKE 'MANUAL-%' THEN coalesce((SELECT mm.user_id FROM public.manual_customer_merges mm WHERE mm.manual_customer_id=coalesce(l.renewal_customer_id,o.id)),l.renewal_customer_id,o.id) ELSE coalesce(o.user_id,(SELECT c.owner_id FROM private.app_credentials c WHERE c.order_id=o.id LIMIT 1),o.id) END AS customer_id
  FROM private.orders o LEFT JOIN public.order_checkout_links l ON l.order_id=o.id WHERE o.paid_at IS NOT NULL AND o.status::text<>'cancelled' AND coalesce(o.customer_type,'')<>'vpn'
 ), customers AS (
  SELECT p.id user_id,p.username,p.display_name,true AS has_site FROM public.profiles p
  WHERE public.customer_has_approved_member_role(ARRAY(SELECT r.role FROM public.user_roles r WHERE r.user_id=p.id)) OR EXISTS(SELECT 1 FROM public.manually_added_customers m WHERE m.user_id=p.id) OR EXISTS(SELECT 1 FROM private.app_credentials c WHERE c.owner_id=p.id) OR EXISTS(SELECT 1 FROM paid WHERE paid.customer_id=p.id)
  UNION ALL
  (SELECT DISTINCT ON (paid.customer_id) paid.customer_id,coalesce(nm.name,pc.app_login_name,paid.existing_username),paid.shipping_name,false
  FROM paid
  LEFT JOIN private.pending_order_credentials pc ON pc.order_id=paid.id
  LEFT JOIN public.manual_customer_names nm ON nm.customer_id=paid.customer_id
  WHERE NOT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=paid.customer_id) AND NOT EXISTS(SELECT 1 FROM public.manual_name_customers mn WHERE mn.id=paid.customer_id) ORDER BY paid.customer_id,paid.created_at,paid.id)
  UNION ALL
  SELECT n.id,NULL,n.name,false FROM public.manual_name_customers n WHERE NOT EXISTS(SELECT 1 FROM public.manual_customer_merges mm WHERE mm.manual_customer_id=n.id)
 ), accounts AS (
  SELECT c.owner_id customer_id,c.id,c.app_login_name,c.expiry_at FROM private.app_credentials c WHERE NOT EXISTS(SELECT 1 FROM paid WHERE paid.id=c.order_id AND (paid.customer_type='manual' OR paid.order_ref LIKE 'MANUAL-%'))
  UNION ALL
  SELECT paid.customer_id,paid.id,coalesce(c.app_login_name,cr.app_login_name,paid.existing_username,paid.shipping_name),coalesce(l.subscription_expiry_at,c.expiry_at,cr.expiry_at,CASE WHEN term.months>0 THEN paid.created_at+make_interval(months=>term.months) END) FROM paid LEFT JOIN private.pending_order_credentials c ON c.order_id=paid.id LEFT JOIN public.order_checkout_links l ON l.order_id=paid.id LEFT JOIN LATERAL (SELECT app_login_name,expiry_at FROM private.app_credentials WHERE order_id=paid.id LIMIT 1) cr ON true LEFT JOIN LATERAL (SELECT sum(public.package_item_months(i.product_name)*greatest(coalesce(i.quantity,1),1))::int months FROM public.order_items i WHERE i.order_id=paid.id) term ON true WHERE l.renewal_account_id IS NULL AND (paid.customer_type='manual' OR paid.order_ref LIKE 'MANUAL-%' OR c.order_id IS NOT NULL)
 ), rows AS (
  SELECT cu.user_id,cu.username,cu.display_name,cu.has_site,
   (SELECT jsonb_agg(jsonb_build_object('id',c.id,'login',c.app_login_name,'expiresAt',c.expiry_at) ORDER BY c.expiry_at NULLS LAST) FROM accounts c WHERE c.customer_id=cu.user_id) accounts,
   (SELECT string_agg(i.quantity||' × '||i.product_name,', ' ORDER BY i.id) FROM order_items i WHERE i.order_id=(SELECT id FROM paid WHERE customer_id=cu.user_id ORDER BY paid_at DESC,created_at DESC,id LIMIT 1)) package,
   (SELECT max(paid_at) FROM paid WHERE customer_id=cu.user_id AND (customer_type='existing' OR EXISTS(SELECT 1 FROM order_checkout_links l WHERE l.order_id=paid.id AND l.customer_kind IN('existing','renewal')))) renewed_at,
   (SELECT min(paid_at) FROM paid WHERE customer_id=cu.user_id) first_subscription_at,
   coalesce((SELECT r.referrer_name FROM order_referrals r JOIN paid ON paid.id=r.order_id WHERE paid.customer_id=cu.user_id ORDER BY paid.created_at LIMIT 1),
    (SELECT coalesce(nullif(trim(rp.display_name),''),rp.username) FROM invites i JOIN profiles rp ON rp.id=i.created_by WHERE i.used_by=cu.user_id AND i.created_by<>cu.user_id ORDER BY i.used_at NULLS LAST,i.created_at LIMIT 1)) referrer_name,
   (SELECT jsonb_agg(jsonb_build_object('orderId',paid.id,'ref',paid.order_ref,'paidAt',paid.paid_at,'referrerId',r.referrer_user_id,'referrerName',r.referrer_name,
     'referrerAccounts',coalesce((SELECT jsonb_agg(jsonb_build_object('id',c.id,'login',c.app_login_name,'expiresAt',c.expiry_at) ORDER BY c.expiry_at) FROM private.app_credentials c WHERE c.owner_id=r.referrer_user_id),'[]'::jsonb),'rewardedAt',w.awarded_at) ORDER BY paid.paid_at)
    FROM paid JOIN order_referrals r ON r.order_id=paid.id LEFT JOIN referral_month_rewards w ON w.order_id=paid.id
    WHERE paid.customer_id=cu.user_id AND public.referral_reward_eligible(paid.id)) rewards
  FROM customers cu
 )
 SELECT coalesce(jsonb_agg(jsonb_build_object('userId',user_id,'username',username,'displayName',display_name,'hasSiteAccount',has_site,'accounts',coalesce(accounts,'[]'::jsonb),'package',package,'renewedAt',renewed_at,'firstSubscriptionAt',first_subscription_at,'referrerName',referrer_name,'rewards',coalesce(rewards,'[]'::jsonb)) ORDER BY lower(coalesce(username,display_name,''))),'[]'::jsonb) INTO result FROM rows;
 RETURN result;
END $function$;

CREATE OR REPLACE FUNCTION public.admin_customer_subscription_list()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
BEGIN
 IF NOT public.has_any_role(auth.uid(),ARRAY['admin','management','staff']::public.app_role[]) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(c.value || jsonb_build_object(
 'manualExpiryDate',(SELECT n.subscription_expiry_date FROM public.manual_name_customers n WHERE n.id=(c.value->>'userId')::uuid OR n.id IN (SELECT mm.manual_customer_id FROM public.manual_customer_merges mm WHERE mm.user_id=(c.value->>'userId')::uuid) ORDER BY n.subscription_expiry_date DESC NULLS LAST LIMIT 1),'manualSetupPending',EXISTS(SELECT 1 FROM public.manually_added_customers m JOIN auth.users au ON au.id=m.user_id WHERE m.user_id=(c.value->>'userId')::uuid AND au.raw_user_meta_data->>'needs_profile'='true'),'username',CASE WHEN coalesce((c.value->>'hasSiteAccount')::boolean,false) THEN c.value->>'username' ELSE coalesce(u.username,c.value->>'username') END,
 'accounts',coalesce((SELECT jsonb_agg(ac.value || jsonb_build_object('package',coalesce(p.name,recorded.package,CASE WHEN jsonb_array_length(c.value->'accounts')=1 THEN c.value->>'package' END),'packageProductId',a.product_id) ORDER BY ac.ordinality)
 FROM jsonb_array_elements(coalesce(c.value->'accounts','[]'::jsonb)) WITH ORDINALITY ac(value,ordinality)
 LEFT JOIN public.customer_account_packages a ON a.customer_id=(c.value->>'userId')::uuid AND a.account_id=(ac.value->>'id')::uuid
 LEFT JOIN public.products p ON p.id=a.product_id
 LEFT JOIN LATERAL (SELECT string_agg(i.product_name,', ' ORDER BY i.id) package FROM public.order_items i WHERE i.order_id=coalesce((SELECT cr.order_id FROM private.app_credentials cr WHERE cr.id=(ac.value->>'id')::uuid),(SELECT pc.order_id FROM private.pending_order_credentials pc WHERE pc.order_id=(ac.value->>'id')::uuid LIMIT 1))) recorded ON true),'[]'::jsonb)
 ) ORDER BY c.ordinality),'[]'::jsonb)
 FROM jsonb_array_elements(public.admin_customer_subscription_details()) WITH ORDINALITY c(value,ordinality)
 LEFT JOIN public.customer_list_usernames u ON u.customer_id=(c.value->>'userId')::uuid);
END $function$;
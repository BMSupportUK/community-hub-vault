CREATE OR REPLACE FUNCTION public.transfer_player_vpn(p_owner uuid, p_target uuid, p_source uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_catalog AS $$
DECLARE v_account uuid; v_slots integer; v_held integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('vpn-transfer:' || p_owner::text, 0));
 IF NOT EXISTS (SELECT 1 FROM public.player_devices WHERE id=p_target AND user_id=p_owner AND credential_id IS NOT NULL) THEN RETURN jsonb_build_object('error','That device is not linked to your account.'); END IF;
 SELECT coalesce(sum(greatest(1,s.slots)),0) INTO v_slots FROM public.vpn_subscriptions s CROSS JOIN LATERAL public.vpn_credential_expiry(s.credential_id) c WHERE s.user_id=p_owner AND s.active AND c.owner_id=p_owner AND (c.expiry_at > now() OR (c.expiry_at IS NULL AND s.source='admin')) AND (s.paid_until IS NULL OR s.paid_until > now());
 IF v_slots=0 THEN RETURN jsonb_build_object('error','You do not have an active purchased VPN.'); END IF;
 IF EXISTS (SELECT 1 FROM public.vpn_accounts WHERE user_id=p_owner AND device_id=p_target) THEN RETURN jsonb_build_object('ok',true); END IF;
 IF p_source IS NULL THEN
  SELECT count(*) INTO v_held FROM public.vpn_accounts WHERE user_id=p_owner AND device_id IS NOT NULL;
  IF v_held >= v_slots THEN RETURN jsonb_build_object('error','Choose the device to move the VPN from.'); END IF;
  SELECT id INTO v_account FROM public.vpn_accounts WHERE user_id=p_owner AND device_id IS NULL ORDER BY updated_at DESC LIMIT 1 FOR UPDATE;
 ELSE
  IF NOT EXISTS (SELECT 1 FROM public.player_devices WHERE id=p_source AND user_id=p_owner) THEN RETURN jsonb_build_object('error','That source device is not linked to your account.'); END IF;
  SELECT id INTO v_account FROM public.vpn_accounts WHERE user_id=p_owner AND device_id=p_source FOR UPDATE;
 END IF;
 IF v_account IS NULL THEN RETURN jsonb_build_object('error','The VPN assignment changed. Refresh your devices and try again.'); END IF;
 UPDATE public.vpn_accounts SET device_id=p_target, enabled=false, server_id=NULL, server_name=NULL, status='off', status_detail=NULL, updated_at=now() WHERE id=v_account AND user_id=p_owner;
 RETURN jsonb_build_object('ok',true);
END; $$;
REVOKE ALL ON FUNCTION public.transfer_player_vpn(uuid,uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_player_vpn(uuid,uuid,uuid) TO service_role;
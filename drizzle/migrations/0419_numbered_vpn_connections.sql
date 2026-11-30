CREATE TABLE public.vpn_connections (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 connection_number integer NOT NULL CHECK (connection_number > 0),
 account_id uuid UNIQUE REFERENCES public.vpn_accounts(id) ON DELETE SET NULL,
 device_id uuid UNIQUE REFERENCES public.player_devices(id) ON DELETE SET NULL,
 PRIMARY KEY (user_id, connection_number)
);
GRANT ALL ON public.vpn_connections TO service_role;
ALTER TABLE public.vpn_connections ENABLE ROW LEVEL SECURITY;
INSERT INTO public.vpn_connections(user_id,connection_number,account_id,device_id)
 SELECT user_id,row_number() OVER (PARTITION BY user_id ORDER BY created_at,id)::integer,id,device_id FROM public.vpn_accounts;

CREATE OR REPLACE FUNCTION public.sync_numbered_vpn_account() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE v_number integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('vpn-transfer:'||NEW.user_id::text,0));
 SELECT connection_number INTO v_number FROM public.vpn_connections WHERE account_id=NEW.id AND user_id=NEW.user_id FOR UPDATE;
 IF v_number IS NOT NULL THEN
  UPDATE public.vpn_connections SET device_id=NEW.device_id WHERE user_id=NEW.user_id AND connection_number=v_number;
 ELSE
  IF NEW.device_id IS NOT NULL THEN
   SELECT connection_number INTO v_number FROM public.vpn_connections WHERE user_id=NEW.user_id AND device_id=NEW.device_id AND account_id IS NULL FOR UPDATE;
  END IF;
  IF v_number IS NOT NULL THEN
   UPDATE public.vpn_connections SET account_id=NEW.id WHERE user_id=NEW.user_id AND connection_number=v_number;
  ELSE
   SELECT min(n) INTO v_number FROM generate_series(1,(SELECT coalesce(max(connection_number),0)+1 FROM public.vpn_connections WHERE user_id=NEW.user_id)) n WHERE NOT EXISTS(SELECT 1 FROM public.vpn_connections c WHERE c.user_id=NEW.user_id AND c.connection_number=n);
   INSERT INTO public.vpn_connections VALUES(NEW.user_id,v_number,NEW.id,NEW.device_id);
  END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.sync_numbered_vpn_account() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.sync_numbered_vpn_account() TO service_role;
CREATE TRIGGER numbered_vpn_account AFTER INSERT OR UPDATE OF device_id ON public.vpn_accounts FOR EACH ROW EXECUTE FUNCTION public.sync_numbered_vpn_account();

CREATE OR REPLACE FUNCTION public.assign_numbered_player_vpn(p_owner uuid,p_target uuid,p_source uuid DEFAULT NULL,p_number integer DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE v_slots integer; v_number integer; v_connection public.vpn_connections%ROWTYPE;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('vpn-transfer:'||p_owner::text,0));
 IF NOT EXISTS(SELECT 1 FROM public.player_devices WHERE id=p_target AND user_id=p_owner AND credential_id IS NOT NULL) THEN RETURN jsonb_build_object('error','That device is not linked to your account.'); END IF;
 SELECT coalesce(sum(greatest(1,s.slots)),0) INTO v_slots FROM public.vpn_subscriptions s CROSS JOIN LATERAL public.vpn_credential_expiry(s.credential_id) c WHERE s.user_id=p_owner AND s.active AND c.owner_id=p_owner AND (c.expiry_at>now() OR (c.expiry_at IS NULL AND s.source='admin')) AND (s.paid_until IS NULL OR s.paid_until>now());
 IF v_slots=0 THEN RETURN jsonb_build_object('error','You do not have an active purchased VPN.'); END IF;
 IF p_number IS NOT NULL AND (p_number<1 OR p_number>v_slots) THEN RETURN jsonb_build_object('error','That VPN connection is not in your paid allowance.'); END IF;
 INSERT INTO public.vpn_connections(user_id,connection_number) SELECT p_owner,n FROM generate_series(1,v_slots) n ON CONFLICT(user_id,connection_number) DO NOTHING;
 IF p_source IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.player_devices WHERE id=p_source AND user_id=p_owner AND credential_id IS NOT NULL) THEN RETURN jsonb_build_object('error','That source device is not linked to your account.'); END IF;
 v_number:=p_number;
 IF v_number IS NULL AND p_source IS NOT NULL THEN SELECT connection_number INTO v_number FROM public.vpn_connections WHERE user_id=p_owner AND device_id=p_source AND connection_number<=v_slots; END IF;
 IF v_number IS NULL AND p_source IS NULL THEN
  SELECT connection_number INTO v_number FROM public.vpn_connections WHERE user_id=p_owner AND device_id=p_target AND connection_number<=v_slots;
  IF v_number IS NULL THEN SELECT connection_number INTO v_number FROM public.vpn_connections WHERE user_id=p_owner AND device_id IS NULL AND connection_number<=v_slots ORDER BY connection_number LIMIT 1; END IF;
 END IF;
 IF v_number IS NULL THEN RETURN jsonb_build_object('error','Choose an available VPN connection or the device to move it from.'); END IF;
 SELECT * INTO v_connection FROM public.vpn_connections WHERE user_id=p_owner AND connection_number=v_number FOR UPDATE;
 IF v_connection.device_id=p_target AND (p_source IS NULL OR p_source=p_target) THEN RETURN jsonb_build_object('ok',true,'connection_number',v_number); END IF;
 IF (p_source IS NOT NULL AND v_connection.device_id IS DISTINCT FROM p_source) OR (p_source IS NULL AND v_connection.device_id IS NOT NULL) THEN RETURN jsonb_build_object('error','The VPN assignment changed. Refresh your devices and try again.'); END IF;
 IF EXISTS(SELECT 1 FROM public.vpn_connections WHERE user_id=p_owner AND device_id=p_target) THEN RETURN jsonb_build_object('error','This device already has a VPN connection.'); END IF;
 IF v_connection.account_id IS NOT NULL THEN
  UPDATE public.vpn_accounts SET device_id=p_target,enabled=false,server_id=NULL,server_name=NULL,status='off',status_detail=NULL,updated_at=now() WHERE id=v_connection.account_id AND user_id=p_owner;
 ELSE
  UPDATE public.vpn_connections SET device_id=p_target WHERE user_id=p_owner AND connection_number=v_number;
 END IF;
 RETURN jsonb_build_object('ok',true,'connection_number',v_number);
END $$;
REVOKE ALL ON FUNCTION public.assign_numbered_player_vpn(uuid,uuid,uuid,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.assign_numbered_player_vpn(uuid,uuid,uuid,integer) TO service_role;

CREATE OR REPLACE FUNCTION public.transfer_player_vpn(p_owner uuid,p_target uuid,p_source uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=public,pg_catalog AS $$ SELECT public.assign_numbered_player_vpn(p_owner,p_target,p_source); $$;
REVOKE ALL ON FUNCTION public.transfer_player_vpn(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_player_vpn(uuid,uuid,uuid) TO service_role;
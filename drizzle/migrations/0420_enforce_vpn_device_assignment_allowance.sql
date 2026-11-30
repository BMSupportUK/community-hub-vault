CREATE OR REPLACE FUNCTION public.guard_vpn_device_allowance() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_catalog AS $$
DECLARE v_slots integer; v_number integer; v_held integer;
BEGIN
 IF NEW.device_id IS NULL THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('vpn-transfer:'||NEW.user_id::text,0));
 SELECT coalesce(sum(greatest(1,s.slots)),0) INTO v_slots FROM public.vpn_subscriptions s CROSS JOIN LATERAL public.vpn_credential_expiry(s.credential_id) c WHERE s.user_id=NEW.user_id AND s.active AND c.owner_id=NEW.user_id AND (c.expiry_at>now() OR (c.expiry_at IS NULL AND s.source='admin')) AND (s.paid_until IS NULL OR s.paid_until>now());
 IF v_slots=0 THEN RAISE EXCEPTION 'No active purchased VPN connection'; END IF;
 SELECT connection_number INTO v_number FROM public.vpn_connections WHERE user_id=NEW.user_id AND (account_id=NEW.id OR (device_id=NEW.device_id AND account_id IS NULL)) ORDER BY (device_id=NEW.device_id) DESC LIMIT 1;
 IF v_number IS NOT NULL AND v_number>v_slots THEN RAISE EXCEPTION 'VPN connection exceeds purchased allowance'; END IF;
 SELECT count(*) INTO v_held FROM public.vpn_connections WHERE user_id=NEW.user_id AND device_id IS NOT NULL AND device_id<>NEW.device_id AND account_id IS DISTINCT FROM NEW.id;
 IF v_held>=v_slots THEN RAISE EXCEPTION 'All purchased VPN connections are assigned'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.guard_vpn_device_allowance() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guard_vpn_device_allowance() TO service_role;
CREATE TRIGGER vpn_device_allowance BEFORE INSERT OR UPDATE OF device_id ON public.vpn_accounts FOR EACH ROW EXECUTE FUNCTION public.guard_vpn_device_allowance();
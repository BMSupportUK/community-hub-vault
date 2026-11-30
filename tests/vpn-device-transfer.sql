-- Integration regression: synthetic devices/account only; all rows roll back.
BEGIN;
DO $$
DECLARE
 owner_id uuid; credential uuid; src uuid := gen_random_uuid(); dest uuid := gen_random_uuid();
 account_id uuid := gen_random_uuid(); result jsonb;
BEGIN
 SELECT s.user_id, s.credential_id INTO owner_id, credential
 FROM public.vpn_subscriptions s CROSS JOIN LATERAL public.vpn_credential_expiry(s.credential_id) c
 WHERE s.active AND c.owner_id=s.user_id AND (c.expiry_at > now() OR (c.expiry_at IS NULL AND s.source='admin'))
 AND (s.paid_until IS NULL OR s.paid_until > now()) LIMIT 1;
 IF owner_id IS NULL THEN RAISE EXCEPTION 'Test needs an existing active VPN entitlement'; END IF;
 INSERT INTO public.player_devices(id,user_id,credential_id,token_hash,name)
 VALUES(src,owner_id,credential,encode(gen_random_bytes(32),'hex'),'VPN transfer regression source'),
       (dest,owner_id,credential,encode(gen_random_bytes(32),'hex'),'VPN transfer regression destination');
 INSERT INTO public.vpn_accounts(id,credential_id,user_id,device_id,vpnr_account_id,username,cred_cipher,enabled,remote_active,expire_at,status)
 VALUES(account_id,credential,owner_id,src,-1,'regression-only','not-a-real-credential',true,false,'2030-11-30','on');
 result := public.transfer_player_vpn(gen_random_uuid(),dest,src);
 IF NOT (result ? 'error') THEN RAISE EXCEPTION 'Foreign owner was allowed to transfer'; END IF;
 result := public.transfer_player_vpn(owner_id,dest,src);
 IF result->>'ok' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Owned transfer failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.vpn_accounts WHERE id=account_id AND device_id=dest AND NOT enabled AND status='off' AND expire_at='2030-11-30') THEN RAISE EXCEPTION 'Destination, off state or existing expiry not preserved'; END IF;
 IF EXISTS(SELECT 1 FROM public.vpn_accounts WHERE id=account_id AND device_id=src) THEN RAISE EXCEPTION 'Old device retained VPN'; END IF;
 result := public.transfer_player_vpn(owner_id,src,dest);
 IF result->>'ok' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Reverse transfer failed'; END IF;
 result := public.transfer_player_vpn(owner_id,dest,dest);
 IF NOT (result ? 'error') THEN RAISE EXCEPTION 'Stale source was accepted'; END IF;
 IF has_function_privilege('authenticated','public.transfer_player_vpn(uuid,uuid,uuid)','EXECUTE') THEN RAISE EXCEPTION 'Unverified customer could call privileged transfer directly'; END IF;
END;
$$;
ROLLBACK;
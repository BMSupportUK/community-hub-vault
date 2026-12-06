CREATE OR REPLACE FUNCTION public.sensitive_gate_open(p_gate text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public,pg_catalog
AS $$
 SELECT CASE WHEN p_gate = 'shop-orders' THEN
   auth.uid() IS NOT NULL AND public.has_any_role(auth.uid(), ARRAY['admin'::public.app_role,'management'::public.app_role])
 ELSE EXISTS(SELECT 1 FROM public.sensitive_gate_sessions WHERE user_id=auth.uid() AND session_id=public.profile_auth_session_id() AND gate=p_gate AND unlocked_until>now()) END
$$;
REVOKE ALL ON FUNCTION public.sensitive_gate_open(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sensitive_gate_open(text) TO authenticated, service_role;
COMMENT ON FUNCTION public.sensitive_gate_open(text) IS 'Orders use authenticated admin/management roles; discounts and player settings retain session-bound unlocks.';
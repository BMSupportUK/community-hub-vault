CREATE OR REPLACE FUNCTION public.admin_order_stage_counts()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, private, pg_catalog AS $$
  WITH r AS (
    SELECT o.status::text AS st, o.paid_at IS NOT NULL AS paid, o.manual_pay_method IS NOT NULL AS manual,
      EXISTS (SELECT 1 FROM public.order_invoices i WHERE i.order_id = o.id AND i.paid_at IS NULL
        AND upper(coalesce(i.status,'')) NOT IN ('PAID','CANCELED','CANCELLED','VOIDED')) AS invoiced
    FROM private.orders o
    WHERE o.status::text IN ('pending','processing','paid')
      AND public.has_any_role(auth.uid(), ARRAY['admin'::app_role,'management'::app_role])
  )
  SELECT jsonb_build_object(
    'fresh', count(*) FILTER (WHERE st='pending' AND NOT paid AND NOT manual AND NOT invoiced),
    'awaiting', count(*) FILTER (WHERE NOT paid AND NOT (st='pending' AND NOT manual AND NOT invoiced) AND (st='processing' OR manual OR invoiced)),
    'setup', count(*) FILTER (WHERE NOT (st='pending' AND NOT paid AND NOT manual AND NOT invoiced) AND NOT (NOT paid AND (st='processing' OR manual OR invoiced))),
    'unpaid', count(*) FILTER (WHERE st IN ('pending','processing') AND NOT paid)
  ) FROM r;
$$;
REVOKE ALL ON FUNCTION public.admin_order_stage_counts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_order_stage_counts() TO authenticated;
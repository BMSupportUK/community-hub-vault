CREATE OR REPLACE FUNCTION public.confirm_manual_renewal_cancel(p_order_id uuid, p_confirm boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,private AS $$
DECLARE o private.orders%ROWTYPE; l public.order_checkout_links%ROWTYPE;
BEGIN
 SELECT * INTO l FROM public.order_checkout_links WHERE order_id=p_order_id FOR UPDATE;
 SELECT * INTO o FROM private.orders WHERE id=p_order_id FOR UPDATE;
 IF o.id IS NULL OR NOT (coalesce(o.customer_type,'')='manual' OR coalesce(o.order_ref,'') LIKE 'MANUAL-%') THEN RETURN jsonb_build_object('state','unavailable'); END IF;
 IF o.status::text='cancelled' THEN RETURN jsonb_build_object('state','cancelled','ref',o.order_ref); END IF;
 IF o.status::text<>'pending' OR o.paid_at IS NOT NULL OR o.completed_at IS NOT NULL THEN RETURN jsonb_build_object('state','unavailable'); END IF;
 IF l.payment_lock_until > now() OR EXISTS(SELECT 1 FROM public.order_payments p WHERE p.order_id=p_order_id AND lower(coalesce(p.status,'')) NOT IN ('failed','cancelled','canceled','expired','unpaid')) OR EXISTS(SELECT 1 FROM public.order_invoices i WHERE i.order_id=p_order_id AND upper(coalesce(i.status,'')) NOT IN ('CANCELED','CANCELLED','VOID','DELETED','FAILED')) THEN RETURN jsonb_build_object('state','payment_check'); END IF;
 IF NOT p_confirm THEN RETURN jsonb_build_object('state','ready','ref',o.order_ref); END IF;
 UPDATE private.orders SET status='cancelled' WHERE id=p_order_id AND status::text='pending' AND paid_at IS NULL AND completed_at IS NULL;
 RETURN jsonb_build_object('state','cancelled','ref',o.order_ref);
END $$;
REVOKE ALL ON FUNCTION public.confirm_manual_renewal_cancel(uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_manual_renewal_cancel(uuid,boolean) TO service_role;
CREATE OR REPLACE FUNCTION public.enforce_single_package_order_item()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.product_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.quantity IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'Only one package can be bought per order. Place a separate order for another one.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.order_items i WHERE i.order_id = NEW.order_id AND i.product_id IS NOT NULL AND i.id IS DISTINCT FROM NEW.id) THEN
    RAISE EXCEPTION 'Only one package can be bought per order. Place a separate order for another one.';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER order_items_single_package
BEFORE INSERT OR UPDATE OF quantity, product_id, order_id ON public.order_items
FOR EACH ROW EXECUTE FUNCTION public.enforce_single_package_order_item();
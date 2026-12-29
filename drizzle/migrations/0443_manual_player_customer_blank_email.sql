ALTER TABLE public.player_offsite_customers DROP CONSTRAINT player_offsite_customers_email_check;
ALTER TABLE public.player_offsite_customers ADD CONSTRAINT player_offsite_customers_email_check
  CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR (email = '' AND manual_customer_id IS NOT NULL));
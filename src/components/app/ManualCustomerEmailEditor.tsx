import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { memberEmailSchema, memberEmailError } from "@/lib/member-email-validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function ManualCustomerEmailEditor({ customerId }: { customerId: string }) {
  const [email, setEmail] = useState("");
  const current = useQuery({
    queryKey: ["manual-customer-email", customerId],
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_manual_customer_email", { p_customer_id: customerId });
      if (error) throw new Error(error.message);
      return data ?? "";
    },
  });
  useEffect(() => { if (current.data !== undefined) setEmail(current.data); }, [current.data]);
  const validation = email.trim() ? memberEmailError(email) : null;
  const save = useMutation({
    mutationFn: async () => {
      const value = email.trim() ? memberEmailSchema.parse(email) : "";
      const { error } = await supabase.rpc("admin_set_manual_customer_email", { p_customer_id: customerId, p_email: value });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Customer email saved");
      await current.refetch();
    },
  });
  return <section className="space-y-2 border-b border-border pb-4">
    <label className="block space-y-1 text-sm">Customer email<Input aria-label="Customer email" type="email" autoComplete="email" value={email} disabled={current.isPending || !!current.error || save.isPending} aria-invalid={!!validation} onChange={(event) => setEmail(event.target.value)} /></label>
    <p className="text-xs text-muted-foreground">Contact email only. Saving does not create a website account or send an email.</p>
    {(validation || current.error || save.error) && <p role="alert" className="text-sm text-destructive">{validation || current.error?.message || save.error?.message}</p>}
    <Button size="sm" disabled={current.isPending || !!current.error || save.isPending || !!validation || email.trim().toLowerCase() === current.data} onClick={() => save.mutate()}>{save.isPending ? "Saving…" : "Save email"}</Button>
  </section>;
}
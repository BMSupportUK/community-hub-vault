import { type ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { canAccessCustomerAdministration } from "@/lib/customer-admin-access";

/** Compatibility wrapper: authenticated roles replace the retired page PIN gate. */
export function OrdersUnlockGate({ children }: { children: ReactNode; title?: string }) {
  const { roles, loading } = useAuth();
  if (loading || !canAccessCustomerAdministration(roles)) return null;
  return <>{children}</>;
}

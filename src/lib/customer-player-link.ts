export type CustomerPlayerLink = { customer_id: string; account_id: string | null; login: string | null; device_count: number };
export function customerHasLinkedPlayer(rows: readonly CustomerPlayerLink[], customerId: string, accounts?: readonly { id: string; login: string }[]) {
  return rows.some(row => row.customer_id === customerId && Number(row.device_count) > 0 && (!accounts || accounts.some(account => row.account_id ? account.id === row.account_id : account.login === row.login)));
}

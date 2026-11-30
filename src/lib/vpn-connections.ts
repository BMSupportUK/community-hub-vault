/** Public connection labels, deliberately excluding provider account details. */
export type VpnConnection = { number: number; deviceId: string | null; name: string | null; status: string };
export function numberedVpnConnections(
  slots: number,
  rows: { connection_number: number; device_id: string | null; account_id: string | null }[],
  devices: { id: string; name: string }[],
  accounts: { id: string; enabled: boolean; status: string | null }[],
): VpnConnection[] {
  return Array.from({ length: Math.max(0, slots) }, (_, index) => {
    const number = index + 1;
    const row = rows.find(r => r.connection_number === number);
    const device = devices.find(d => d.id === row?.device_id);
    const account = accounts.find(a => a.id === row?.account_id);
    return { number, deviceId: device?.id ?? null, name: device?.name ?? null,
      status: device && account?.enabled ? account.status ?? "off" : "off" };
  });
}
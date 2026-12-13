/** Calendar dates are local Date objects, but the business day is always UK time. */
export function manualOrderToday(now: Date): Date {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: 'numeric', day: 'numeric',
  }).formatToParts(now);
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return new Date(value('year'), value('month') - 1, value('day'), 12);
}

export function defaultManualOrderDate(expiry: string | null | undefined, now: Date): Date {
  const expires = expiry ? new Date(expiry) : null;
  return expires && Number.isFinite(expires.getTime()) && expires.getTime() > now.getTime()
    ? manualOrderToday(expires)
    : manualOrderToday(now);
}

export function resolveManualOrderDate(selected: Date, overridden: boolean, expiry: string | null | undefined, now: Date): Date {
  return overridden ? selected : defaultManualOrderDate(expiry, now);
}
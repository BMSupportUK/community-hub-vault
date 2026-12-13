import { describe, expect, it } from 'bun:test';
import { defaultManualOrderDate, manualOrderToday, resolveManualOrderDate } from '../src/lib/manual-order-date';

const day = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()];
const now = new Date('2026-12-13T10:37:00Z');

describe('manual order creation date', () => {
  it('uses creation day for expired subscriptions', () => {
    expect(day(defaultManualOrderDate('2026-11-07T19:00:00Z', now))).toEqual([2026, 12, 13]);
  });
  it('keeps future expiry for an active subscription', () => {
    expect(day(defaultManualOrderDate('2026-12-20T19:00:00Z', now))).toEqual([2026, 12, 20]);
  });
  it('treats expiry at the current instant as expired', () => {
    expect(day(defaultManualOrderDate(now.toISOString(), now))).toEqual([2026, 12, 13]);
  });
  it('resets missing and invalid expiry to creation day', () => {
    for (const expiry of [null, undefined, '', 'invalid']) {
      expect(day(defaultManualOrderDate(expiry, now))).toEqual([2026, 12, 13]);
    }
  });
  it('recalculates when switching accounts', () => {
    expect(day(defaultManualOrderDate('2026-12-20T19:00:00Z', now))).toEqual([2026, 12, 20]);
    expect(day(defaultManualOrderDate('2026-12-12T19:00:00Z', now))).toEqual([2026, 12, 13]);
  });
  it('rechecks automatic dates when an overnight draft is saved', () => {
    const savedAt = new Date('2026-12-14T00:01:00Z');
    expect(day(resolveManualOrderDate(manualOrderToday(now), false, null, savedAt))).toEqual([2026, 12, 14]);
    expect(day(resolveManualOrderDate(manualOrderToday(now), false, '2026-12-13T23:59:00Z', savedAt))).toEqual([2026, 12, 14]);
  });
  it('preserves deliberate calendar overrides', () => {
    const selected = new Date(2026, 10, 7);
    expect(resolveManualOrderDate(selected, true, null, now)).toBe(selected);
  });
  it('uses UK midnight during summer time', () => {
    expect(day(manualOrderToday(new Date('2026-07-01T23:30:00Z')))).toEqual([2026, 7, 2]);
  });
  it('handles both UK daylight-saving transitions', () => {
    for (const instant of ['2026-03-29T00:30:00Z', '2026-03-29T01:30:00Z']) {
      expect(day(manualOrderToday(new Date(instant)))).toEqual([2026, 3, 29]);
    }
    for (const instant of ['2026-10-25T00:30:00Z', '2026-10-25T01:30:00Z']) {
      expect(day(manualOrderToday(new Date(instant)))).toEqual([2026, 10, 25]);
    }
  });
});
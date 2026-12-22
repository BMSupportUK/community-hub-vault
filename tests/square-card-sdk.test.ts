import { afterEach, expect, test } from 'bun:test';
import { loadSquareCardSdk } from '../src/lib/square-card-sdk';

const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
afterEach(() => {
  if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
  else Reflect.deleteProperty(globalThis, 'document');
  if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
  else Reflect.deleteProperty(globalThis, 'window');
});
function browser() {
  const scripts: { src: string; onload?: () => void; onerror?: () => void; remove: () => void }[] = [];
  const windowMock = { setTimeout, clearTimeout, Square: undefined as unknown };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: windowMock });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    createElement: () => ({ src: '', remove() {} }),
    head: { appendChild: (script: typeof scripts[number]) => scripts.push(script) },
  } });
  return { scripts, windowMock };
}
test('concurrent card opens share one environment-specific SDK load', async () => {
  const { scripts, windowMock } = browser();
  const first = loadSquareCardSdk('sandbox');
  const second = loadSquareCardSdk('sandbox');
  expect(second).toBe(first);
  expect(scripts.length).toBe(1);
  expect(scripts[0]?.src).toBe('https://sandbox.web.squarecdn.com/v1/square.js');
  const sdk = { payments() {} }; windowMock.Square = sdk;
  scripts[0]?.onload?.();
  expect(await first).toBe(sdk);
});
test('a downloaded SDK without Square can be reloaded instead of caching failure', async () => {
  const { scripts, windowMock } = browser();
  const failed = loadSquareCardSdk('production');
  const rejection = failed.catch(error => error.message);
  scripts[0]?.onload?.();
  expect(await rejection).toBe('Square card entry did not load');
  const retry = loadSquareCardSdk('production');
  expect(retry).not.toBe(failed);
  expect(scripts.length).toBe(2);
  const sdk = { payments() {} }; windowMock.Square = sdk;
  scripts[1]?.onload?.();
  expect(await retry).toBe(sdk);
});
test('a card prepared before the password is handed out once, then later opens build their own', async () => {
  const { scripts, windowMock } = browser();
  const { prepareSquareCard, takeSquareCard, knownSquareSettings } = await import('../src/lib/square-card-sdk?fresh') as typeof import('../src/lib/square-card-sdk');
  const settings = { applicationId: 'app-1', locationId: 'loc-1', environment: 'sandbox' as const };
  let built = 0;
  const sdk = { payments: () => ({ card: async () => ({ id: ++built }) }) };
  windowMock.Square = sdk;
  prepareSquareCard(settings);
  prepareSquareCard(settings);
  scripts.at(-1)?.onload?.();
  expect(knownSquareSettings()).toEqual(settings);
  const first = await takeSquareCard(settings) as unknown as { id: number };
  expect(first.id).toBe(1);
  expect(built).toBe(1);
  const second = await takeSquareCard(settings) as unknown as { id: number };
  expect(second.id).toBe(2);
});
test('card fields drawn before the password are moved into the page without being drawn again', async () => {
  const { scripts, windowMock } = browser();
  const moved: unknown[] = [];
  const appended: Record<string, unknown>[] = [];
  const doc = document as unknown as Record<string, unknown>;
  const createScript = doc['createElement'] as () => object;
  doc['createElement'] = (tag: string) => tag === 'div' ? { id: '', style: { cssText: '' }, inert: false, setAttribute() {}, removeAttribute() {}, remove() {} } : createScript();
  doc['body'] = { moveBefore() {}, appendChild: (node: Record<string, unknown>) => appended.push(node) };
  const { prepareSquareCard, showSquareCard } = await import('../src/lib/square-card-sdk?early') as typeof import('../src/lib/square-card-sdk');
  const settings = { applicationId: 'app-2', locationId: 'loc-2', environment: 'sandbox' as const };
  const attaches: string[] = [];
  let built = 0;
  windowMock.Square = { payments: () => ({ card: async () => ({ id: ++built, attach: async (selector: string) => { attaches.push(selector); }, destroy: async () => {} }) }) };
  prepareSquareCard(settings);
  scripts.at(-1)?.onload?.();
  const slot = { id: 'slot', moveBefore: (node: unknown) => moved.push(node) } as unknown as HTMLElement;
  const first = await showSquareCard(settings, slot);
  expect(attaches).toEqual([`#${String(appended[0]?.['id'])}`]);
  expect(moved).toEqual([appended[0]]);
  expect((appended[0]?.['style'] as { cssText: string }).cssText).toBe('');
  expect((first.card as unknown as { id: number }).id).toBe(1);
  // A later open (retry, second visit) has no early card left and draws its own in the slot.
  const second = await showSquareCard(settings, slot);
  expect(attaches.at(-1)).toBe('#slot');
  expect(moved.length).toBe(1);
  expect((second.card as unknown as { id: number }).id).toBe(2);
});
test('a browser that cannot move drawn fields still uses the card prepared before the password', async () => {
  const { scripts, windowMock } = browser();
  const { prepareSquareCard, showSquareCard } = await import('../src/lib/square-card-sdk?nomove') as typeof import('../src/lib/square-card-sdk');
  const settings = { applicationId: 'app-3', locationId: 'loc-3', environment: 'sandbox' as const };
  const attaches: string[] = [];
  let built = 0;
  windowMock.Square = { payments: () => ({ card: async () => ({ id: ++built, attach: async (selector: string) => { attaches.push(selector); }, destroy: async () => {} }) }) };
  prepareSquareCard(settings);
  scripts.at(-1)?.onload?.();
  const shown = await showSquareCard(settings, { id: 'slot' } as unknown as HTMLElement);
  expect((shown.card as unknown as { id: number }).id).toBe(1);
  expect(built).toBe(1);
  expect(attaches).toEqual(['#slot']);
});

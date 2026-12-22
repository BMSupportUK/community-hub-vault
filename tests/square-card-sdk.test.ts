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
function page(movable: boolean) {
  const { scripts, windowMock } = browser();
  const body: unknown[] = [];
  const doc = document as unknown as Record<string, unknown>;
  const createScript = doc['createElement'] as () => object;
  let n = 0;
  doc['createElement'] = (tag: string) => tag === 'div' ? { id: `d${++n}`, style: { cssText: '' }, inert: false, setAttribute() {}, removeAttribute() {}, remove() {} } : createScript();
  doc['body'] = { appendChild: (node: unknown) => body.push(node), ...(movable ? { moveBefore: (node: unknown) => body.push(node) } : {}) };
  const inSlot: unknown[] = [];
  const slot = { appendChild: (node: unknown) => inSlot.push(node), ...(movable ? { moveBefore: (node: unknown) => inSlot.push(node) } : {}) } as unknown as HTMLElement;
  const attaches: string[] = []; const destroyed: number[] = [];
  let built = 0;
  windowMock.Square = { payments: () => ({ card: async () => { const id = ++built; return { id, attach: async (selector: string) => { attaches.push(selector); }, destroy: async () => { destroyed.push(id); } }; } }) };
  return { scripts, body, inSlot, slot, attaches, destroyed, built: () => built };
}
const cardId = (shown: { card: unknown }) => (shown.card as { id: number }).id;
type Sdk = typeof import('../src/lib/square-card-sdk');

test('card fields drawn before the password are moved into the page without being drawn again', async () => {
  const t = page(true);
  const { prepareSquareCard, showSquareCard } = await import('../src/lib/square-card-sdk?early') as Sdk;
  const settings = { applicationId: 'app-2', locationId: 'loc-2', environment: 'sandbox' as const };
  prepareSquareCard(settings);
  t.scripts.at(-1)?.onload?.();
  const shown = await showSquareCard(settings, t.slot);
  expect(t.attaches.length).toBe(1);
  expect(t.inSlot).toEqual([t.body[0]]);
  expect((t.body[0] as { style: { cssText: string } }).style.cssText).toBe('');
  expect(cardId(shown)).toBe(1);
});
test('switching payment option and back reuses the same drawn card fields', async () => {
  const t = page(true);
  const { prepareSquareCard, showSquareCard } = await import('../src/lib/square-card-sdk?switch') as Sdk;
  const settings = { applicationId: 'app-4', locationId: 'loc-4', environment: 'sandbox' as const };
  prepareSquareCard(settings);
  t.scripts.at(-1)?.onload?.();
  const first = await showSquareCard(settings, t.slot);
  first.release(true);
  expect((t.body.at(-1) as { inert: boolean }).inert).toBe(true);
  const again = await showSquareCard(settings, t.slot);
  expect(cardId(again)).toBe(1);
  expect(t.built()).toBe(1);
  expect(t.attaches.length).toBe(1);
  expect(t.destroyed).toEqual([]);
});
test('card fields are destroyed, not kept, once the order is paid', async () => {
  const t = page(true);
  const { prepareSquareCard, showSquareCard } = await import('../src/lib/square-card-sdk?paid') as Sdk;
  const settings = { applicationId: 'app-5', locationId: 'loc-5', environment: 'sandbox' as const };
  prepareSquareCard(settings);
  t.scripts.at(-1)?.onload?.();
  (await showSquareCard(settings, t.slot)).release(false);
  await Promise.resolve();
  expect(t.destroyed).toEqual([1]);
  expect(cardId(await showSquareCard(settings, t.slot))).toBe(2);
});
test('a browser that cannot move drawn fields still uses the card prepared before the password', async () => {
  const t = page(false);
  const { prepareSquareCard, showSquareCard } = await import('../src/lib/square-card-sdk?nomove') as Sdk;
  const settings = { applicationId: 'app-3', locationId: 'loc-3', environment: 'sandbox' as const };
  prepareSquareCard(settings);
  t.scripts.at(-1)?.onload?.();
  const shown = await showSquareCard(settings, t.slot);
  expect(cardId(shown)).toBe(1);
  expect(t.built()).toBe(1);
  expect(t.attaches.length).toBe(1);
  expect(t.inSlot.length).toBe(1);
});

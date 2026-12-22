export type SquareCard = {
  attach: (selector: string) => Promise<void>;
  destroy: () => Promise<void>;
  tokenize: (details: Record<string, unknown>) => Promise<{ status: string; token?: string; errors?: { message?: string }[] }>;
};
type SquareSdk = { payments: (applicationId: string, locationId: string) => { card: () => Promise<SquareCard> } };
type Environment = 'sandbox' | 'production';
const loads = new Map<Environment, Promise<SquareSdk>>();
const sdkUrl = (environment: Environment) => environment === 'sandbox'
  ? 'https://sandbox.web.squarecdn.com/v1/square.js' : 'https://web.squarecdn.com/v1/square.js';

/** Only fetch the public SDK asset; no card fields or order data before password verification. */
export function warmSquareCardEntry() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('link[data-square-warmup]')) return;
  for (const environment of ['production', 'sandbox'] as const) {
    const connection = document.createElement('link');
    connection.rel = 'preconnect'; connection.href = new URL(sdkUrl(environment)).origin;
    connection.dataset.squareWarmup = 'true'; document.head.appendChild(connection);
  }
  const preload = document.createElement('link');
  preload.rel = 'preload'; preload.as = 'script'; preload.href = sdkUrl('production');
  preload.dataset.squareWarmup = 'true'; document.head.appendChild(preload);
}

export function loadSquareCardSdk(environment: Environment): Promise<SquareSdk> {
  const cached = loads.get(environment);
  if (cached) return cached;
  const promise = new Promise<SquareSdk>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = sdkUrl(environment); script.async = true;
    const fail = (message: string) => { window.clearTimeout(timeout); loads.delete(environment); script.remove(); reject(new Error(message)); };
    const timeout = window.setTimeout(() => fail('Secure card entry took too long to load. Please try again.'), 20000);
    script.onload = () => {
      const square = (window as unknown as { Square?: SquareSdk }).Square;
      if (!square) { fail('Square card entry did not load'); return; }
      window.clearTimeout(timeout); resolve(square);
    };
    script.onerror = () => fail('Could not load secure card entry. Please try again.');
    document.head.appendChild(script);
  });
  loads.set(environment, promise);
  return promise;
}

export type SquareCardSettings = { applicationId: string; locationId: string; environment: Environment };
const keyOf = (s: SquareCardSettings) => `${s.environment}:${s.applicationId}:${s.locationId}`;
let known: SquareCardSettings | null = null;
let prepared: { key: string; card: Promise<SquareCard>; drawn: Promise<HTMLElement | 'unused' | 'spent'> } | null = null;

export function createSquareCard(settings: SquareCardSettings): Promise<SquareCard> {
  return loadSquareCardSdk(settings.environment).then(sdk => sdk.payments(settings.applicationId, settings.locationId).card());
}

type Movable = { moveBefore?: (node: Node, child: Node | null) => void };
const OFFSCREEN = 'position:fixed;left:-10000px;top:0;width:480px;visibility:hidden;pointer-events:none';

/**
 * Draws the card fields out of sight so they can be shown the instant the order unlocks.
 * Only where the browser can move them without reloading (moveBefore); elsewhere they are
 * drawn after unlock as before. Hidden, inert and unreachable until then.
 */
async function drawOffscreen(card: Promise<SquareCard>): Promise<HTMLElement | 'unused' | 'spent'> {
  if (typeof document === 'undefined' || typeof (document.body as Movable | null)?.moveBefore !== 'function') return 'unused';
  const host = document.createElement('div');
  host.id = `square-card-early-${Math.random().toString(36).slice(2)}`;
  hide(host);
  document.body.appendChild(host);
  try { await (await card).attach(`#${host.id}`); return host; }
  catch { host.remove(); return 'spent'; }
}

/**
 * Builds and draws the card entry while the customer is still typing their order password.
 * Nothing is visible and no order data is involved: Square's application and location IDs
 * are public by design, and a charge still needs the order password on the server.
 */
export function prepareSquareCard(settings: SquareCardSettings) {
  known = settings;
  const key = keyOf(settings);
  if (prepared?.key === key) return;
  const card = createSquareCard(settings);
  const entry = { key, card, drawn: drawOffscreen(card) };
  card.catch(() => { if (prepared === entry) prepared = null; });
  prepared = entry;
}

export function knownSquareSettings(): SquareCardSettings | null { return known; }

/** A card can be attached once, so the prepared one is handed out a single time; later opens build their own. */
export function takeSquareCard(settings: SquareCardSettings): Promise<SquareCard> {
  if (prepared?.key !== keyOf(settings)) return createSquareCard(settings);
  const card = prepared.card; prepared = null;
  return card.catch(() => createSquareCard(settings));
}

function hide(host: HTMLElement) { host.style.cssText = OFFSCREEN; host.setAttribute('aria-hidden', 'true'); host.inert = true; }
function reveal(host: HTMLElement) { host.style.cssText = ''; host.removeAttribute('aria-hidden'); host.inert = false; }

/**
 * Puts a card's fields into the page slot. Fields already drawn out of sight are moved in
 * without reloading; otherwise they are drawn in the slot now. `release(true)` puts the drawn
 * fields back out of sight for the next open (switching payment option and back), so they
 * never have to load twice; `release(false)` destroys them (paid, or the browser cannot move them).
 */
export function showSquareCard(settings: SquareCardSettings, slot: HTMLElement): Promise<{ card: SquareCard; release: (keep: boolean) => void }> {
  // One at a time: an open that starts while another is finishing waits for it to hand its fields back, instead of drawing a second set.
  const turn = showing.then(() => new Promise<void>(resolve => setTimeout(resolve, 0))).then(() => placeSquareCard(settings, slot));
  showing = turn.catch(() => {});
  return turn;
}
let showing: Promise<unknown> = Promise.resolve();
async function placeSquareCard(settings: SquareCardSettings, slot: HTMLElement): Promise<{ card: SquareCard; release: (keep: boolean) => void }> {
  const key = keyOf(settings);
  const movable = typeof (slot as Movable).moveBefore === 'function' && typeof (document.body as Movable | null)?.moveBefore === 'function';
  const handle = (card: SquareCard, host: HTMLElement) => ({ card, release: (keep: boolean) => {
    if (keep && movable && !prepared && host.isConnected !== false) {
      try {
        (document.body as Movable).moveBefore?.(host, null); hide(host);
        prepared = { key, card: Promise.resolve(card), drawn: Promise.resolve(host) };
        return;
      } catch { /* fall through and destroy */ }
    }
    void card.destroy().catch(() => {}); host.remove();
  } });
  const entry = prepared?.key === key ? prepared : null;
  let ready: SquareCard | null = null;
  if (entry) {
    prepared = null;
    const drawn = await entry.drawn.catch(() => 'spent' as const);
    if (typeof drawn !== 'string') {
      const card = await entry.card;
      (slot as Movable).moveBefore?.(drawn, null); reveal(drawn);
      return handle(card, drawn);
    }
    // A failed early drawing spends that card; a browser that cannot move fields keeps it ready to draw here.
    if (drawn === 'spent') void entry.card.then(c => c.destroy()).catch(() => {});
    else ready = await entry.card.catch(() => null);
  }
  const card = ready ?? await createSquareCard(settings);
  const host = document.createElement('div');
  host.id = `square-card-${Math.random().toString(36).slice(2)}`;
  slot.appendChild(host);
  try { await card.attach(`#${host.id}`); }
  catch (error) { host.remove(); throw error; }
  return handle(card, host);
}

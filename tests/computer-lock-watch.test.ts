import { afterEach, describe, expect, it } from "bun:test";
import { askComputerLockAccess, computerLockAccess, watchComputerLock } from "../src/lib/computer-lock-watch";

const globals = globalThis as Record<string, unknown>;
const saved = { IdleDetector: globals["IdleDetector"], navigator: globals["navigator"] };
afterEach(() => { globals["IdleDetector"] = saved.IdleDetector; Object.defineProperty(globalThis, "navigator", { value: saved.navigator, configurable: true }); });

type Fake = { screenState: "locked" | "unlocked"; change: () => void; started: boolean };
function install(state: "granted" | "prompt" | "denied", answer: "granted" | "denied" = "granted") {
  const made: Fake[] = [];
  class IdleDetector {
    screenState: "locked" | "unlocked" = "unlocked";
    change = () => {};
    started = false;
    constructor() { made.push(this as unknown as Fake); }
    addEventListener(_type: string, listener: () => void) { this.change = listener; }
    async start() { this.started = true; }
    static async requestPermission() { return answer; }
  }
  globals["IdleDetector"] = IdleDetector;
  Object.defineProperty(globalThis, "navigator", { value: { permissions: { query: async () => ({ state }) } }, configurable: true });
  return made;
}
const settle = () => new Promise(resolve => setTimeout(resolve, 5));

describe("computer lock watch", () => {
  it("reports a locked computer and ignores an unlock", async () => {
    const made = install("granted");
    let locks = 0;
    watchComputerLock(() => { locks += 1; });
    await settle();
    expect(made[0]?.started).toBe(true);
    expect(locks).toBe(0);
    made[0]!.screenState = "locked"; made[0]!.change();
    expect(locks).toBe(1);
    made[0]!.screenState = "unlocked"; made[0]!.change();
    expect(locks).toBe(1);
  });
  it("never starts without the browser's permission", async () => {
    const made = install("prompt");
    watchComputerLock(() => { throw new Error("must not run"); });
    await settle();
    expect(made.length).toBe(0);
    expect(await computerLockAccess()).toBe("prompt");
  });
  it("stops reporting once stopped", async () => {
    const made = install("granted");
    let locks = 0;
    const stop = watchComputerLock(() => { locks += 1; });
    await settle();
    stop();
    made[0]!.screenState = "locked"; made[0]!.change();
    expect(locks).toBe(0);
  });
  it("a refused question is reported as not allowed, and a browser without the signal is unsupported", async () => {
    install("prompt", "denied");
    expect(await askComputerLockAccess()).toBe(false);
    globals["IdleDetector"] = undefined;
    expect(await computerLockAccess()).toBe("unsupported");
    expect(await askComputerLockAccess()).toBe(false);
  });
});

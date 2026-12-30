import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { SelfCheckFields, selfCheckTicketText, scrubSelfCheckText, SELF_CHECK_LIMIT } from "../src/lib/player-self-check";

const Report = z.object(SelfCheckFields);

describe("BM Player connection check report", () => {
  test("lists each check once with its result and the verdict", () => {
    const text = selfCheckTicketText({
      checks: [
        { id: "internet", status: "ok", note: "Connected" },
        { id: "speed", status: "warn", note: "4.2 Mbps download" },
        { id: "speed", status: "ok", note: "duplicate" },
        { id: "service", status: "fail", note: "Login refused" },
      ],
      verdict: "Your internet is too slow for HD channels.",
      device: "Fire TV Stick", version: "7.20",
    });
    expect(text).toContain("✓ Internet connection: Connected");
    expect(text).toContain("! Speed: 4.2 Mbps download");
    expect(text).not.toContain("duplicate");
    expect(text).toContain("✗ TV service and login: Login refused");
    expect(text).toContain("Result: Your internet is too slow for HD channels.");
    expect(text).toContain("Fire TV Stick · BM Player 7.20");
  });
  test("never carries a service address or login", () => {
    const text = selfCheckTicketText({
      checks: [{ id: "service", status: "fail", note: "http://tv.example.com:8080/player_api.php?username=bob&password=secret failed" },
        { id: "device", status: "ok", note: "host 185.12.4.9:8080 user=bob" }],
      verdict: "See tv.example.com:8080",
    });
    for (const leak of ["example.com", "8080", "bob", "secret", "185.12.4.9"]) expect(text).not.toContain(leak);
    expect(scrubSelfCheckText("4.2 Mbps, 38 ms, 1.2 GB free")).toBe("4.2 Mbps, 38 ms, 1.2 GB free");
  });
  test("rejects unknown checks, unknown results and oversized notes", () => {
    const ok = { checks: [{ id: "vpn", status: "ok", note: "Off" }], verdict: "All good" };
    expect(Report.safeParse(ok).success).toBe(true);
    expect(Report.safeParse({ ...ok, checks: [{ id: "address", status: "ok", note: "" }] }).success).toBe(false);
    expect(Report.safeParse({ ...ok, checks: [{ id: "vpn", status: "great", note: "" }] }).success).toBe(false);
    expect(Report.safeParse({ ...ok, checks: [{ id: "vpn", status: "ok", note: "x".repeat(201) }] }).success).toBe(false);
    expect(Report.safeParse({ ...ok, checks: [] }).success).toBe(false);
    expect(SELF_CHECK_LIMIT).toBe(3);
  });
});

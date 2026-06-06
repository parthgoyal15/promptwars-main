import { describe, it, expect, beforeEach } from "vitest";
import { checkRateLimit, resetStore } from "@/lib/rateLimit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    resetStore();
  });

  it("allows the first request from an IP", () => {
    const result = checkRateLimit("1.2.3.4");
    expect(result.allowed).toBe(true);
    expect(result.retryAfter).toBeUndefined();
  });

  it("allows requests up to the maximum limit", () => {
    for (let i = 0; i < 10; i++) {
      expect(checkRateLimit("1.2.3.5").allowed).toBe(true);
    }
  });

  it("blocks the 11th request from the same IP", () => {
    for (let i = 0; i < 10; i++) {
      checkRateLimit("1.2.3.6");
    }
    const result = checkRateLimit("1.2.3.6");
    expect(result.allowed).toBe(false);
    expect(result.retryAfter).toBeGreaterThan(0);
  });

  it("tracks different IPs independently", () => {
    for (let i = 0; i < 10; i++) checkRateLimit("10.0.0.1");
    const resultA = checkRateLimit("10.0.0.1");
    const resultB = checkRateLimit("10.0.0.2");

    expect(resultA.allowed).toBe(false);
    expect(resultB.allowed).toBe(true);
  });

  it("resets the window after expiry", () => {
    const ip = "192.168.1.1";
    for (let i = 0; i < 10; i++) checkRateLimit(ip);
    expect(checkRateLimit(ip).allowed).toBe(false);

    // Simulate window expiry by clearing the store
    resetStore();
    expect(checkRateLimit(ip).allowed).toBe(true);
  });
});

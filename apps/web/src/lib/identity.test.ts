import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAnonymousId, getSessionId } from "./identity";

describe("getAnonymousId", () => {
  beforeEach(() => {
    document.cookie = "kubit_anonymous_id=; Max-Age=0; Path=/";
  });

  it("mints an id once and reuses it on subsequent calls", () => {
    const first = getAnonymousId();
    expect(first).not.toBe("");
    const second = getAnonymousId();
    expect(second).toBe(first);
    expect(document.cookie).toContain("kubit_anonymous_id=");
  });
});

describe("getSessionId", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-24T12:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("reuses the same id within the 30-minute window", () => {
    const first = getSessionId();
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSessionId()).toBe(first);
  });

  it("rolls to a fresh id once the window elapses", () => {
    const first = getSessionId();
    vi.advanceTimersByTime(31 * 60 * 1000);
    const rolled = getSessionId();
    expect(rolled).not.toBe(first);
    expect(rolled).not.toBe("");
  });
});

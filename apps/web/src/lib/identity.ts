/**
 * Kubit behavior identity primitives, browser-only.
 *
 * Mirrors the canonical keys @kubit-ai/sentry uses so every Kubit emitter lands
 * on the same identity:
 *   - `user.anonymous_id` — persistent ~365d cookie, minted once and reused so
 *     the anonymous→registered funnel resolves to a single visitor.
 *   - `session.id` — 30-minute HARD-CLOCK session (measured from when it
 *     started, not an inactivity timeout), persisted so it survives navigation.
 *
 * All functions degrade to "" under SSR / no-DOM instead of throwing — an
 * analytics id must never break the flow it rides on.
 */

const ANON_COOKIE = "kubit_anonymous_id";
const SESSION_KEY = "kubit_session";
const ANON_MAX_AGE_S = 365 * 24 * 60 * 60;
const SESSION_WINDOW_MS = 30 * 60 * 1000;

function uuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : "";
}

function writeCookie(name: string, value: string, maxAgeS: number): void {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=${encodeURIComponent(
    value,
  )}; Max-Age=${maxAgeS}; Path=/; SameSite=Lax`;
}

/** The visitor's persistent anonymous id; minted once, reused for ~365 days. */
export function getAnonymousId(): string {
  if (typeof document === "undefined") return "";
  let id = readCookie(ANON_COOKIE);
  if (!id) {
    id = uuid();
    writeCookie(ANON_COOKIE, id, ANON_MAX_AGE_S);
  }
  return id;
}

/** The current 30-minute rolling session id (hard clock from session start). */
export function getSessionId(): string {
  if (typeof localStorage === "undefined") return "";
  const now = Date.now();
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { id?: string; start?: number };
      if (
        parsed &&
        typeof parsed.id === "string" &&
        typeof parsed.start === "number" &&
        now - parsed.start < SESSION_WINDOW_MS
      ) {
        return parsed.id;
      }
    }
  } catch {
    // Corrupt entry — fall through and mint a fresh session.
  }
  const id = uuid();
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id, start: now }));
  return id;
}

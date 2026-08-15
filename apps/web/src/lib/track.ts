import { getAnonymousId, getSessionId } from "./identity";
import type { AttrValue } from "./otlp";

/**
 * Fire a Kubit behavior event. Fire-and-forget: attaches the visitor's
 * anonymous id + rolling session id, POSTs to the server-side `/api/track`
 * route (which holds the Kubit key), and never throws into the calling UI.
 * No-op during SSR.
 */
export function track(
  event: string,
  props: Record<string, AttrValue> = {},
  userId?: string,
): void {
  if (typeof window === "undefined") return;

  const body = JSON.stringify({
    event,
    timeUnixMs: Date.now(),
    anonymousId: getAnonymousId(),
    sessionId: getSessionId(),
    userId,
    url: window.location.pathname,
    props,
  });

  try {
    void fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      /* analytics must never disrupt the user */
    });
  } catch {
    /* fetch unavailable — swallow */
  }
}

import { randomBytes } from "node:crypto";
import { buildOtlpTracePayload, type AttrValue } from "../../../lib/otlp";

export const runtime = "nodejs";

const KUBIT_ENDPOINT =
  process.env.KUBIT_OTEL_ENDPOINT ?? "https://otel.kubit.ai/v1/traces";
const SERVICE_NAME = "@beacon/web";
const SERVICE_VERSION = "0.1.0";

type TrackBody = {
  event?: unknown;
  timeUnixMs?: unknown;
  anonymousId?: unknown;
  sessionId?: unknown;
  userId?: unknown;
  url?: unknown;
  props?: unknown;
};

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Keep only scalar prop values, namespaced under `event.*` to avoid clashes. */
function flattenProps(props: unknown): Record<string, AttrValue> {
  const out: Record<string, AttrValue> = {};
  if (props && typeof props === "object") {
    for (const [key, value] of Object.entries(props as Record<string, unknown>)) {
      if (
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
      ) {
        out[`event.${key}`] = value;
      }
    }
  }
  return out;
}

/**
 * Behavior-event ingress. Accepts a small JSON envelope from the client,
 * shapes it into an OTLP span, and tees it to the Kubit Behavior workspace
 * with the server-held `KUBIT_API_KEY`. Always returns 204 for valid input —
 * analytics must never surface an error to the user.
 */
export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.KUBIT_API_KEY;
  if (!apiKey) {
    // Behavior analytics not configured in this environment — accept + no-op.
    return new Response(null, { status: 204 });
  }

  let body: TrackBody;
  try {
    body = (await request.json()) as TrackBody;
  } catch {
    return new Response("invalid json", { status: 400 });
  }

  const event = str(body.event);
  if (!event) {
    return new Response("event is required", { status: 400 });
  }

  const timeUnixMs =
    typeof body.timeUnixMs === "number" ? body.timeUnixMs : Date.now();

  const payload = buildOtlpTracePayload({
    event,
    timeUnixMs,
    traceId: randomBytes(16).toString("hex"),
    spanId: randomBytes(8).toString("hex"),
    attributes: {
      "user.anonymous_id": str(body.anonymousId),
      "session.id": str(body.sessionId),
      "user.id": str(body.userId),
      "page.path": str(body.url),
      ...flattenProps(body.props),
    },
    resource: {
      "service.name": SERVICE_NAME,
      "service.version": SERVICE_VERSION,
      "deployment.environment": process.env.NODE_ENV ?? "development",
    },
    scopeName: SERVICE_NAME,
    scopeVersion: SERVICE_VERSION,
  });

  try {
    await fetch(KUBIT_ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify(payload),
    });
  } catch {
    // Swallow — never fail a user action because the collector is unreachable.
  }

  return new Response(null, { status: 204 });
}

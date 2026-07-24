/**
 * OTLP/HTTP+JSON trace payload builder for Kubit behavior events.
 *
 * A behavior event is encoded as a single zero-duration OTLP span (span name =
 * event name), matching the wire contract of `@kubit-ai/otel` / `@kubit-ai/sentry`.
 * The Kubit collector accepts JSON, so this needs no protobuf/OTel SDK — the
 * server route serializes the returned object and POSTs it with an `x-api-key`.
 */

export type AttrValue = string | number | boolean;

export type OtlpAnyValue =
  | { stringValue: string }
  | { intValue: string }
  | { doubleValue: number }
  | { boolValue: boolean };

export interface OtlpKeyValue {
  key: string;
  value: OtlpAnyValue;
}

export interface OtlpSpan {
  traceId: string;
  spanId: string;
  name: string;
  kind: number;
  startTimeUnixNano: string;
  endTimeUnixNano: string;
  attributes: OtlpKeyValue[];
  status: { code: number };
}

export interface OtlpExportRequest {
  resourceSpans: Array<{
    resource: { attributes: OtlpKeyValue[] };
    scopeSpans: Array<{
      scope: { name: string; version: string };
      spans: OtlpSpan[];
    }>;
  }>;
}

export interface BuildOtlpInput {
  event: string;
  timeUnixMs: number;
  traceId: string;
  spanId: string;
  attributes: Record<string, AttrValue | null | undefined>;
  resource: Record<string, AttrValue | null | undefined>;
  scopeName: string;
  scopeVersion: string;
}

/** SpanKind.INTERNAL — browser-side behavior spans have no remote peer. */
const SPAN_KIND_INTERNAL = 1;
/** StatusCode.UNSET — behavior events are neither ok nor error. */
const STATUS_UNSET = 0;

/** Milliseconds since epoch → OTLP nanosecond timestamp string. */
export function toUnixNano(ms: number): string {
  return `${Math.trunc(ms)}000000`;
}

function toAnyValue(value: AttrValue): OtlpAnyValue {
  if (typeof value === "boolean") return { boolValue: value };
  if (typeof value === "number") {
    return Number.isInteger(value)
      ? { intValue: String(value) }
      : { doubleValue: value };
  }
  return { stringValue: value };
}

/** Encode a flat attribute map to OTLP key/values, dropping null/undefined. */
export function toKeyValues(
  record: Record<string, AttrValue | null | undefined>,
): OtlpKeyValue[] {
  const out: OtlpKeyValue[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined || value === null) continue;
    out.push({ key, value: toAnyValue(value) });
  }
  return out;
}

/** Build the OTLP export request for a single behavior event. */
export function buildOtlpTracePayload(input: BuildOtlpInput): OtlpExportRequest {
  const nano = toUnixNano(input.timeUnixMs);
  return {
    resourceSpans: [
      {
        resource: { attributes: toKeyValues(input.resource) },
        scopeSpans: [
          {
            scope: { name: input.scopeName, version: input.scopeVersion },
            spans: [
              {
                traceId: input.traceId,
                spanId: input.spanId,
                name: input.event,
                kind: SPAN_KIND_INTERNAL,
                startTimeUnixNano: nano,
                endTimeUnixNano: nano,
                attributes: toKeyValues(input.attributes),
                status: { code: STATUS_UNSET },
              },
            ],
          },
        ],
      },
    ],
  };
}

import { describe, expect, it } from "vitest";
import { buildOtlpTracePayload, toKeyValues, toUnixNano } from "./otlp";

describe("toUnixNano", () => {
  it("converts milliseconds to a nanosecond string", () => {
    expect(toUnixNano(1_700_000_000_000)).toBe("1700000000000000000");
  });
});

describe("toKeyValues", () => {
  it("encodes strings, integers, and booleans and skips undefined/null", () => {
    const kvs = toKeyValues({
      a: "x",
      n: 3,
      b: true,
      skip: undefined,
      nope: null,
    });
    expect(kvs).toEqual([
      { key: "a", value: { stringValue: "x" } },
      { key: "n", value: { intValue: "3" } },
      { key: "b", value: { boolValue: true } },
    ]);
  });

  it("uses doubleValue for non-integer numbers", () => {
    expect(toKeyValues({ price: 49.99 })).toEqual([
      { key: "price", value: { doubleValue: 49.99 } },
    ]);
  });
});

describe("buildOtlpTracePayload", () => {
  const payload = buildOtlpTracePayload({
    event: "page_view",
    timeUnixMs: 1_700_000_000_000,
    traceId: "0af7651916cd43dd8448eb211c80319c",
    spanId: "b7ad6b7169203331",
    attributes: { "user.anonymous_id": "anon-1", "session.id": "sess-1" },
    resource: { "service.name": "@beacon/web" },
    scopeName: "@beacon/web",
    scopeVersion: "0.1.0",
  });

  const span = payload.resourceSpans[0].scopeSpans[0].spans[0];

  it("nests exactly one span under resourceSpans/scopeSpans", () => {
    expect(payload.resourceSpans[0].scopeSpans[0].spans).toHaveLength(1);
  });

  it("names the span after the event, INTERNAL kind, zero duration, ok status", () => {
    expect(span.name).toBe("page_view");
    expect(span.kind).toBe(1);
    expect(span.traceId).toBe("0af7651916cd43dd8448eb211c80319c");
    expect(span.spanId).toBe("b7ad6b7169203331");
    expect(span.startTimeUnixNano).toBe("1700000000000000000");
    expect(span.endTimeUnixNano).toBe("1700000000000000000");
    expect(span.status).toEqual({ code: 0 });
  });

  it("carries identity attributes on the span", () => {
    expect(span.attributes).toContainEqual({
      key: "user.anonymous_id",
      value: { stringValue: "anon-1" },
    });
    expect(span.attributes).toContainEqual({
      key: "session.id",
      value: { stringValue: "sess-1" },
    });
  });

  it("puts service.name on the resource and names the scope", () => {
    const rs = payload.resourceSpans[0];
    expect(rs.resource.attributes).toContainEqual({
      key: "service.name",
      value: { stringValue: "@beacon/web" },
    });
    expect(rs.scopeSpans[0].scope).toEqual({
      name: "@beacon/web",
      version: "0.1.0",
    });
  });
});

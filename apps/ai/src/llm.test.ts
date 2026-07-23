import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import {
  BasicTracerProvider,
  InMemorySpanExporter,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-base";

const messagesCreate = vi.fn();

vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create: messagesCreate };
  },
}));

// Imported after the mock so the client uses the stubbed SDK.
const { CLAUDE_MODEL, createLlmClient } = await import("./llm.js");

const exporter = new InMemorySpanExporter();
const provider = new BasicTracerProvider({
  spanProcessors: [new SimpleSpanProcessor(exporter)],
});

const anthropicResponse = {
  id: "msg_123",
  model: "claude-sonnet-4-6-20990101",
  stop_reason: "end_turn",
  usage: { input_tokens: 42, output_tokens: 17 },
  content: [{ type: "text", text: "  Hello world  " }],
};

beforeAll(() => {
  trace.setGlobalTracerProvider(provider);
});

afterEach(() => {
  exporter.reset();
  messagesCreate.mockReset();
});

afterAll(async () => {
  await provider.shutdown();
  trace.disable();
});

describe("createLlmClient", () => {
  it("returns the trimmed text from the LLM response", async () => {
    messagesCreate.mockResolvedValue(anthropicResponse);

    const llm = createLlmClient("sk-test");
    const result = await llm.complete("system prompt", "user prompt");

    expect(result).toBe("Hello world");
  });

  it("emits one gen_ai span with request and response attributes", async () => {
    messagesCreate.mockResolvedValue(anthropicResponse);

    const llm = createLlmClient("sk-test");
    await llm.complete("system prompt", "user prompt");

    const spans = exporter.getFinishedSpans();
    expect(spans).toHaveLength(1);

    const span = spans[0];
    expect(span.name).toBe(`chat ${CLAUDE_MODEL}`);
    expect(span.attributes).toMatchObject({
      "gen_ai.operation.name": "chat",
      "gen_ai.system": "anthropic",
      "gen_ai.request.model": CLAUDE_MODEL,
      "gen_ai.request.max_tokens": 1024,
      "gen_ai.response.id": "msg_123",
      "gen_ai.response.model": "claude-sonnet-4-6-20990101",
      "gen_ai.usage.input_tokens": 42,
      "gen_ai.usage.output_tokens": 17,
    });
    expect(span.attributes["gen_ai.response.finish_reasons"]).toEqual([
      "end_turn",
    ]);
    expect(span.status.code).toBe(SpanStatusCode.UNSET);
  });

  it("marks the span as errored when the response is not text", async () => {
    messagesCreate.mockResolvedValue({
      ...anthropicResponse,
      content: [{ type: "tool_use" }],
    });

    const llm = createLlmClient("sk-test");

    await expect(llm.complete("system prompt", "user prompt")).rejects.toThrow(
      "Unexpected LLM response format",
    );

    const spans = exporter.getFinishedSpans();
    expect(spans).toHaveLength(1);
    expect(spans[0].status.code).toBe(SpanStatusCode.ERROR);
  });
});

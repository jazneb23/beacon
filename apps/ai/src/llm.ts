import Anthropic from "@anthropic-ai/sdk";
import { SpanStatusCode, trace } from "@opentelemetry/api";

export const CLAUDE_MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 1024;

const tracer = trace.getTracer("@beacon/ai");

export type LlmClient = {
  complete(system: string, user: string): Promise<string>;
};

/** Create an Anthropic client wrapper for text completions. */
export function createLlmClient(apiKey: string): LlmClient {
  const client = new Anthropic({ apiKey });

  return {
    async complete(system: string, user: string): Promise<string> {
      return tracer.startActiveSpan(
        `chat ${CLAUDE_MODEL}`,
        {
          attributes: {
            "gen_ai.operation.name": "chat",
            "gen_ai.system": "anthropic",
            "gen_ai.request.model": CLAUDE_MODEL,
            "gen_ai.request.max_tokens": MAX_TOKENS,
          },
        },
        async (span) => {
          try {
            const response = await client.messages.create({
              model: CLAUDE_MODEL,
              max_tokens: MAX_TOKENS,
              system,
              messages: [{ role: "user", content: user }],
            });

            span.setAttributes({
              "gen_ai.response.id": response.id,
              "gen_ai.response.model": response.model,
              "gen_ai.usage.input_tokens": response.usage.input_tokens,
              "gen_ai.usage.output_tokens": response.usage.output_tokens,
            });
            if (response.stop_reason) {
              span.setAttribute("gen_ai.response.finish_reasons", [
                response.stop_reason,
              ]);
            }

            const block = response.content[0];
            if (!block || block.type !== "text") {
              throw new Error("Unexpected LLM response format");
            }

            return block.text.trim();
          } catch (err) {
            span.setStatus({
              code: SpanStatusCode.ERROR,
              message: err instanceof Error ? err.message : String(err),
            });
            span.recordException(err as Error);
            throw err;
          } finally {
            span.end();
          }
        },
      );
    },
  };
}

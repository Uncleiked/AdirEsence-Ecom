import assert from "node:assert/strict";
import test from "node:test";
import { APICallError, ToolLoopAgent, stepCountIs, streamText, tool } from "ai";
import { z } from "zod";
import {
  AIConfigurationError,
  DEFAULT_GROQ_MODEL,
  getAIErrorResponse,
  getGroqModel,
  isAIConfigured,
} from "../lib/ai/groq.ts";

const fakeKey = "gsk_contract_test_not_a_real_key";
const completion = (message: unknown, reason = "stop") =>
  Response.json({
    id: "chat_contract",
    object: "chat.completion",
    created: 1,
    model: DEFAULT_GROQ_MODEL,
    choices: [{ index: 0, message, finish_reason: reason }],
    usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
  });

test("missing Groq credentials fail before an outbound request", () => {
  for (const env of [{}, { GROQ_API_KEY: "  " }]) {
    assert.equal(isAIConfigured(env), false);
    assert.throws(() => getGroqModel({ env }), AIConfigurationError);
  }
});

test("the Groq provider uses the configured model and completes a real SDK tool round trip", async () => {
  let requests = 0;
  let executed = 0;
  const model = getGroqModel({
    env: { GROQ_API_KEY: fakeKey, GROQ_MODEL: "openai/gpt-oss-20b" },
    fetch: async (url, init) => {
      assert.equal(
        String(url),
        "https://api.groq.com/openai/v1/chat/completions",
      );
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        `Bearer ${fakeKey}`,
      );
      const body = JSON.parse(String(init?.body));
      assert.equal(body.model, "openai/gpt-oss-20b");
      requests++;
      if (requests === 1) {
        assert.equal(body.tools[0].function.name, "searchProducts");
        return completion(
          {
            role: "assistant",
            content: null,
            tool_calls: [
              {
                id: "jorts_call",
                type: "function",
                function: {
                  name: "searchProducts",
                  arguments: JSON.stringify({ category: "shorts" }),
                },
              },
            ],
          },
          "tool_calls",
        );
      }
      const result = body.messages.find(
        (message: { role: string }) => message.role === "tool",
      );
      assert.equal(result.tool_call_id, "jorts_call");
      assert.match(result.content, /adire-jort/);
      return completion({
        role: "assistant",
        content: "Meet the Adire jorts: /shop/products/adire-jort",
      });
    },
  });
  const agent = new ToolLoopAgent({
    model,
    stopWhen: stepCountIs(4),
    tools: {
      searchProducts: tool({
        inputSchema: z.object({ category: z.string() }),
        execute: async ({ category }) => {
          executed++;
          assert.equal(category, "shorts");
          return {
            products: [
              { name: "Adire Jort", productUrl: "/shop/products/adire-jort" },
            ],
          };
        },
      }),
    },
  });
  const result = await agent.generate({ prompt: "Show me the jorts" });
  assert.equal(requests, 2);
  assert.equal(executed, 1);
  assert.match(result.text, /\/shop\/products\/adire-jort/);
});

test("the configured Groq model streams text through the existing AI SDK", async () => {
  const model = getGroqModel({
    env: { GROQ_API_KEY: fakeKey },
    fetch: async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      assert.equal(body.model, DEFAULT_GROQ_MODEL);
      assert.equal(body.stream, true);
      const chunks =
        [
          {
            id: "stream_test",
            created: 1,
            model: DEFAULT_GROQ_MODEL,
            choices: [
              {
                index: 0,
                delta: { role: "assistant", content: "Find your " },
                finish_reason: null,
              },
            ],
          },
          {
            id: "stream_test",
            created: 1,
            model: DEFAULT_GROQ_MODEL,
            choices: [
              { index: 0, delta: { content: "pattern." }, finish_reason: null },
            ],
          },
          {
            id: "stream_test",
            created: 1,
            model: DEFAULT_GROQ_MODEL,
            choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
          },
        ]
          .map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`)
          .join("") + "data: [DONE]\n\n";
      return new Response(chunks, {
        headers: { "content-type": "text/event-stream" },
      });
    },
  });
  const result = streamText({ model, prompt: "Hello" });
  let text = "";
  for await (const chunk of result.textStream) text += chunk;
  assert.equal(text, "Find your pattern.");
  assert.equal(await result.finishReason, "stop");
});

test("provider errors return useful retry messages without diagnostic or credential details", () => {
  const error = new APICallError({
    message: `Sensitive upstream diagnostic ${fakeKey}`,
    url: "https://api.groq.com",
    requestBodyValues: {},
    statusCode: 429,
  });
  const failure = getAIErrorResponse(error);
  assert.equal(failure.status, 429);
  assert.match(failure.message, /try again/i);
  assert.ok(!failure.message.includes(fakeKey));
  const unavailable = getAIErrorResponse(new AIConfigurationError());
  assert.equal(unavailable.status, 503);
  assert.ok(!unavailable.message.includes("GROQ_API_KEY"));
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  APICallError,
  DefaultChatTransport,
  ToolLoopAgent,
  createAgentUIStreamResponse,
  createUIMessageStream,
  createUIMessageStreamResponse,
  readUIMessageStream,
  stepCountIs,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { handleChatRequest } from "../lib/ai/chat-request.ts";
import { getGroqModel } from "../lib/ai/groq.ts";
import { getChatFailure } from "../lib/ai/chat-client.ts";

const message = {
  id: "question",
  role: "user" as const,
  parts: [{ type: "text" as const, text: "Show me the jorts" }],
};
const request = (body: unknown) =>
  new Request("https://store.test/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
function reply() {
  return createUIMessageStreamResponse({
    stream: createUIMessageStream({
      execute: ({ writer }) => {
        writer.write({ type: "start", messageId: "reply" });
        writer.write({ type: "text-start", id: "reply-text" });
        writer.write({
          type: "text-delta",
          id: "reply-text",
          delta: "Find your pattern.",
        });
        writer.write({ type: "text-end", id: "reply-text" });
        writer.write({ type: "finish" });
      },
    }),
  });
}
function groqStream(
  deltas: Array<{ delta: unknown; finish_reason: string | null }>,
) {
  return new Response(
    deltas
      .map(
        (choice) =>
          `data: ${JSON.stringify({ id: "groq_chat", model: "openai/gpt-oss-120b", created: 1, choices: [{ index: 0, ...choice }] })}\n\n`,
      )
      .join("") + "data: [DONE]\n\n",
    { headers: { "content-type": "text/event-stream" } },
  );
}

test("the real browser transport reaches the authenticated handler and completes streaming tool calls", async () => {
  let calls = 0;
  let searches = 0;
  const model = getGroqModel({
    env: { GROQ_API_KEY: "test-not-a-real-key" },
    fetch: async (_url, init) => {
      const body = JSON.parse(String(init?.body));
      assert.equal(body.stream, true);
      calls++;
      if (calls === 1)
        return groqStream([
          {
            delta: {
              role: "assistant",
              tool_calls: [
                {
                  index: 0,
                  id: "search_1",
                  type: "function",
                  function: {
                    name: "searchProducts",
                    arguments: JSON.stringify({ category: "shorts" }),
                  },
                },
              ],
            },
            finish_reason: null,
          },
          { delta: {}, finish_reason: "tool_calls" },
        ]);
      assert.ok(
        body.messages.some((value: { role: string }) => value.role === "tool"),
      );
      return groqStream([
        {
          delta: {
            role: "assistant",
            content: "Meet the jorts: /shop/products/adire-jort",
          },
          finish_reason: null,
        },
        { delta: {}, finish_reason: "stop" },
      ]);
    },
  });
  const agent = new ToolLoopAgent({
    model,
    stopWhen: stepCountIs(4),
    tools: {
      searchProducts: tool({
        inputSchema: z.object({ category: z.string() }),
        execute: async ({ category }) => {
          assert.equal(category, "shorts");
          searches++;
          return {
            found: true,
            products: [
              { name: "Adire Jort", productUrl: "/shop/products/adire-jort" },
            ],
          };
        },
      }),
    },
  });
  let envelope: Record<string, unknown> = {};
  const transport = new DefaultChatTransport({
    api: "https://store.test/api/chat",
    fetch: async (input, init) => {
      envelope = JSON.parse(String(init?.body));
      return handleChatRequest(new Request(input, init), {
        userId: "qa-sdk-envelope",
        configured: true,
        stream: (messages, signal) =>
          createAgentUIStreamResponse({
            agent,
            uiMessages: messages,
            abortSignal: signal,
          }),
      });
    },
  });
  const stream = await transport.sendMessages({
    chatId: "chat-id-from-useChat",
    trigger: "submit-message",
    messageId: undefined,
    messages: [message],
    abortSignal: new AbortController().signal,
  });
  let answer: UIMessage | undefined;
  for await (const update of readUIMessageStream({
    stream,
    terminateOnError: true,
  }))
    answer = update;
  assert.equal(envelope.id, "chat-id-from-useChat");
  assert.equal(envelope.trigger, "submit-message");
  assert.equal(calls, 2);
  assert.equal(searches, 1);
  assert.match(JSON.stringify(answer), /\/shop\/products\/adire-jort/);
  assert.ok(
    answer?.parts.some(
      (part) =>
        part.type === "tool-searchProducts" &&
        part.state === "output-available",
    ),
  );
});

test("regenerating a response accepts the SDK messageId and trigger", async () => {
  const response = await handleChatRequest(
    request({
      id: "chat",
      trigger: "regenerate-message",
      messageId: "assistant-1",
      messages: [message],
    }),
    { userId: "qa-regenerate", configured: true, stream: async () => reply() },
  );
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Find your pattern/);
});

test("anonymous, malformed and oversized requests never reach the model", async () => {
  let calls = 0;
  const stream = async () => {
    calls++;
    return reply();
  };
  assert.equal(
    (
      await handleChatRequest(request({ messages: [message] }), {
        userId: null,
        configured: true,
        stream,
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await handleChatRequest(
        request({ messages: [message], unexpected: true }),
        { userId: "qa-invalid", configured: true, stream },
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await handleChatRequest(
        request({ messages: [{ ...message, role: "system" }] }),
        { userId: "qa-system", configured: true, stream },
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await handleChatRequest(
        request({
          messages: [
            { ...message, parts: [{ type: "text", text: "x".repeat(70_000) }] },
          ],
        }),
        { userId: "qa-size", configured: true, stream },
      )
    ).status,
    413,
  );
  assert.equal(calls, 0);
});

test("provider and configuration errors reach the client as safe, actionable failures", async () => {
  const unavailable = await handleChatRequest(
    request({ messages: [message] }),
    {
      userId: "qa-config",
      configured: false,
      stream: async () => {
        throw new Error("must not call");
      },
    },
  );
  assert.equal(unavailable.status, 503);
  assert.equal(
    getChatFailure(new Error(await unavailable.text())).code,
    "AI_UNAVAILABLE",
  );
  const limited = await handleChatRequest(request({ messages: [message] }), {
    userId: "qa-provider-rate",
    configured: true,
    stream: async () => {
      throw new APICallError({
        message: "private provider diagnostic",
        url: "https://api.groq.com",
        requestBodyValues: {},
        statusCode: 429,
      });
    },
  });
  assert.equal(limited.status, 429);
  const body = await limited.text();
  assert.ok(!body.includes("private provider diagnostic"));
  assert.equal(getChatFailure(new Error(body)).code, "RATE_LIMITED");
});

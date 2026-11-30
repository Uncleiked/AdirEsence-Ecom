import { z } from "zod";
import type { UIMessage } from "ai";
import { rateLimitHeaders, takeRateLimit } from "../security/rate-limit.ts";
import { AI_UNAVAILABLE_MESSAGE, getAIErrorResponse } from "./groq.ts";

const MAX_CHAT_BYTES = 64 * 1024;

// DefaultChatTransport sends the chat id and trigger as well as messages.
// Accept the SDK envelope explicitly while rejecting unrelated client fields.
export const chatRequestSchema = z
  .object({
    id: z.string().max(200).optional(),
    trigger: z.enum(["submit-message", "regenerate-message"]).optional(),
    messageId: z.string().max(200).optional(),
    messages: z
      .array(
        z
          .object({
            id: z.string().max(200),
            role: z.enum(["user", "assistant"]),
            parts: z.array(z.unknown()).max(50),
          })
          .passthrough(),
      )
      .min(1)
      .max(50),
  })
  .strict();

interface ChatDependencies {
  userId: string | null;
  configured: boolean;
  stream: (messages: UIMessage[], signal: AbortSignal) => Promise<Response>;
}

export async function handleChatRequest(
  request: Request,
  dependencies: ChatDependencies,
) {
  if (!dependencies.userId)
    return Response.json(
      {
        code: "UNAUTHENTICATED",
        error: "Sign in to use the shopping assistant.",
      },
      { status: 401 },
    );
  const rate = takeRateLimit({
    key: `chat:${dependencies.userId}`,
    limit: 20,
    windowMs: 5 * 60 * 1000,
  });
  const headers = rateLimitHeaders(rate);
  if (!rate.allowed)
    return Response.json(
      {
        code: "RATE_LIMITED",
        error: "Too many chat requests. Please try again shortly.",
      },
      { status: 429, headers },
    );
  if (Number(request.headers.get("content-length") ?? 0) > MAX_CHAT_BYTES)
    return Response.json(
      {
        code: "REQUEST_TOO_LARGE",
        error: "This conversation is too long. Start a new conversation.",
      },
      { status: 413, headers },
    );
  const body = await request.text();
  if (Buffer.byteLength(body, "utf8") > MAX_CHAT_BYTES)
    return Response.json(
      {
        code: "REQUEST_TOO_LARGE",
        error: "This conversation is too long. Start a new conversation.",
      },
      { status: 413, headers },
    );
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return Response.json(
      {
        code: "INVALID_REQUEST",
        error: "The message could not be sent. Please try again.",
      },
      { status: 400, headers },
    );
  }
  const parsed = chatRequestSchema.safeParse(json);
  if (!parsed.success)
    return Response.json(
      {
        code: "INVALID_REQUEST",
        error: "The message could not be sent. Please try again.",
      },
      { status: 400, headers },
    );
  if (!dependencies.configured)
    return Response.json(
      { code: "AI_UNAVAILABLE", error: AI_UNAVAILABLE_MESSAGE },
      { status: 503, headers },
    );
  try {
    const response = await dependencies.stream(
      parsed.data.messages as UIMessage[],
      request.signal,
    );
    for (const [name, value] of Object.entries(headers))
      response.headers.set(name, value);
    return response;
  } catch (error) {
    const failure = getAIErrorResponse(error);
    return Response.json(
      {
        code: failure.status === 429 ? "RATE_LIMITED" : "AI_UNAVAILABLE",
        error: failure.message,
      },
      { status: failure.status, headers },
    );
  }
}

import { createAgentUIStreamResponse } from "ai";
import { auth } from "@clerk/nextjs/server";
import { createShoppingAgent } from "@/lib/ai/shopping-agent";
import { getAIErrorResponse, isAIConfigured } from "@/lib/ai/groq";
import { handleChatRequest } from "@/lib/ai/chat-request";

export const maxDuration = 60;

export async function POST(request: Request) {
  const { userId } = await auth();
  return handleChatRequest(request, {
    userId,
    configured: isAIConfigured(),
    stream: (messages, signal) =>
      createAgentUIStreamResponse({
        agent: createShoppingAgent({ userId }),
        uiMessages: messages,
        abortSignal: signal,
        timeout: 45_000,
        sendReasoning: false,
        onError: (error) => getAIErrorResponse(error).message,
      }),
  });
}

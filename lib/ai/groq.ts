import "server-only";
import { createGroq } from "@ai-sdk/groq";
import { APICallError } from "ai";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const AI_UNAVAILABLE_MESSAGE =
  "The shopping assistant is unavailable right now. Please try again shortly or contact us for help.";
type GroqEnvironment = Readonly<Record<string, string | undefined>>;

export class AIConfigurationError extends Error {
  constructor() {
    super("GROQ_API_KEY is missing from the server environment");
    this.name = "AIConfigurationError";
  }
}

export function isAIConfigured(env: GroqEnvironment = process.env) {
  return Boolean(env.GROQ_API_KEY?.trim());
}

/** Both AI features share one server-only provider. Fetch can be supplied in contract tests. */
export function getGroqModel(
  options: { env?: GroqEnvironment; fetch?: typeof fetch } = {},
) {
  const env = options.env ?? process.env;
  const apiKey = env.GROQ_API_KEY?.trim();
  if (!apiKey) throw new AIConfigurationError();
  const provider = createGroq({ apiKey, fetch: options.fetch });
  return provider(env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL);
}

/** Never return provider request bodies, credentials or diagnostic details to the browser. */
export function getAIErrorResponse(error: unknown) {
  const limited = APICallError.isInstance(error) && error.statusCode === 429;
  return {
    status: limited ? 429 : 503,
    message: limited
      ? "The assistant is busy right now. Please try again in a moment."
      : AI_UNAVAILABLE_MESSAGE,
  };
}

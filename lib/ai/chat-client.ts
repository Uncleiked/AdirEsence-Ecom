/** Display known, actionable messages rather than exposing SDK diagnostics. */
export function getChatFailure(error: Error) {
  let code = "NETWORK_ERROR";
  try {
    code = JSON.parse(error.message).code || code;
  } catch {
    /* Stream errors can be plain text. */
  }
  const messages: Record<string, string> = {
    UNAUTHENTICATED:
      "Your session has ended. Sign in again to continue chatting.",
    RATE_LIMITED: "The assistant is busy. Wait a moment, then try again.",
    REQUEST_TOO_LARGE:
      "This conversation is too long. Start a new conversation to continue.",
    INVALID_REQUEST: "Your message could not be sent. Please try again.",
    AI_UNAVAILABLE:
      "The assistant is temporarily unavailable. Please try again shortly.",
    NETWORK_ERROR:
      "The assistant couldn’t reply. Check your connection and try again.",
  };
  return { code, message: messages[code] || messages.AI_UNAVAILABLE };
}
